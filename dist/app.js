'use strict';

const $ = id => document.getElementById(id);
const data = globalThis.FR_DATA;
const engine = globalThis.Fridge;
const content = globalThis.FridgeContent;
const catalog = engine.buildCatalog(data.catalog);
const VERSION = '1.4.2';
const PANTRY_KEY = 'fridge.pantry.v1';
const RELEASES = 'https://github.com/nocoe-ohayo/fridge-of-disappointment/releases';
const ISSUES = 'https://github.com/nocoe-ohayo/fridge-of-disappointment/issues/new';
const TOKEN_VOCAB_URL = 'https://github.com/nocoe-ohayo/fridge-of-disappointment/blob/main/docs/token-vocabulary.json';
const SAMPLE = ['egg', 'rice', 'tomato', 'milk', 'bread'];

function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function writeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* Keep the current session usable if storage is unavailable. */ }
}

const saved = readLocal(PANTRY_KEY, []);
const legacyPantry = Array.isArray(saved) ? saved.filter(id => catalog.records.has(id)) : [];
const stores=globalThis.FridgeStores;
let pantry = new Set(stores.init(legacyPantry,catalog.records.keys()).ingredients);
let mode = 'inverse';
let shown = 12;
let selectedId = null;
// CSS media query boundaries mirror BREAKPOINTS in design-spec.js.
const compact = matchMedia('(max-width: ' + BREAKPOINTS.mobileMax + 'px)');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
let dialogOpener;
let theme = readLocal('fridge.theme', 'auto');
let results = [];
let lastChallengeId = null;
let lastDetailsRow = null;
let feedbackDraft = '';
let feedbackWithDiagnostics = false;
const languageOrder = Object.freeze(orderedLocaleIds());
let localeChoice = readLocal('fridge.locale', 'en');
const savedKun = readLocal('fridge.kun', null);
let kunMode = savedKun === true;
let kunPromptSeen = readLocal('fridge.kunPromptSeen', false) === true || typeof savedKun === 'boolean';
let globalEventHistory = readLocal('fridge.globalEvents.v1', []);
if(!Array.isArray(globalEventHistory))globalEventHistory=[];
globalEventHistory=globalEventHistory.filter(item=>item&&typeof item.key==='string'&&typeof item.eventId==='string'&&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(item.eventId)&&
  Number.isInteger(item.scoreBasisPoints)&&item.scoreBasisPoints>=0&&item.scoreBasisPoints<=10000).slice(-100);
let latestGlobalEvent = globalEventHistory.at(-1) || null;
let globalServerOrigin = readLocal('fridge.globalServer.v1', '');
let locale = resolveLocale(localeChoice === 'auto' ? navigator.language : localeChoice);
const tr = (key, values) => translate(locale, key, values);
const symbolicLocale = () => ['en-x-upside','en-x-sga','en-x-emoji','en-x-morse','en-x-hiero','en-x-leet','en-x-binary','en-x-ai','en-x-token','sux-x-approx','en-x-hex','en-x-base64','en-x-zalgo','en-x-braille','zxx-x-silent','en-x-python','en-x-c','en-x-sql','en-GB-x-ipa','en-US-x-ipa'].includes(locale);
const accessibleText = (key, values) => symbolicLocale() ? translate('en', key, values) : tr(key, values);
const countryName = name => countryLabel(name, locale);
const mealName = name => tr(name);
const minutes = n => n > 0 ? tr('min', { n }) : tr('unknownTime');

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// Decorative artwork is separate from actions and carries no translated text.
function artwork(kind, className = 'empty-art') {
  const art = element('img', undefined, className);
  art.src = kind === 'fridge' ? 'art-fridge.svg' : 'art-setting.svg';
  art.alt = '';
  art.setAttribute('aria-hidden', 'true');
  art.width = 208;
  art.height = 144;
  art.decoding = 'async';
  return art;
}

function button(text, className, action) {
  const node = element('button', text, className);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function symbol(name) {
  const paths = {
    remove: 'M6 6l12 12M18 6 6 18',
    search: 'M15.5 15.5 21 21M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
    chevron: 'm9 6 6 6-6 6',
    matched: 'm5 12 5 5L19 7',
    missing: 'M7 12h10',
    globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c-2.5 3-3.7 6-3.7 9s1.2 6 3.7 9c2.5-3 3.7-6 3.7-9s-1.2-6-3.7-9',
    gear: 'M10 2h4l.5 3 1.7.7 2.5-1.8 2.4 2.4-1.8 2.5.7 1.7 3 .5v3l-3 .5-.7 1.7 1.8 2.5-2.4 2.4-2.5-1.8-1.7.7-.5 3h-4l-.5-3-1.7-.7-2.5 1.8-2.4-2.4 1.8-2.5-.7-1.7-3-.5v-3l3-.5.7-1.7-1.8-2.5 2.4-2.4 2.5 1.8 1.7-.7.5-3M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
    appearance: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 3v18',
    info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v5M12 8h.01',
    feedback: 'M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm3 4h10m-10 4h7',
    share: 'M12 15V3m-4 4 4-4 4 4M6 10H4v11h16V10h-2',
    library: 'M5 4h14v16l-7-5-7 5Z',
    shopping: 'M4 8h16l-1 13H5L4 8Zm4 0V6a4 4 0 0 1 8 0v2m-7 6 2 2 4-4',
    trophy: 'M7 4h10v6a5 5 0 0 1-10 0V4Zm0 2H3v3a4 4 0 0 0 4 4m10-7h4v3a4 4 0 0 1-4 4m-5 2v5m-4 0h8',
    challenge: 'M4 7h16M4 17h16M8 3v8m8 2v8',
    fridge: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 7h14M9 6v2m0 5v4',
    score: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 0v8h8'
  };
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', paths[name]);
  svg.append(path);
  return svg;
}

function link(text, href) {
  const node = element('a', text);
  node.href = href;
  node.target = '_blank';
  node.rel = 'noreferrer';
  return node;
}

function pct(number) { return engine.percentage(number) + '%'; }
function activeScore(row) { return mode === 'normal' ? row.compatibility : row.disappointment; }

function applyTheme() {
  const prefersDark = systemTheme.matches;
  document.documentElement.dataset.theme = theme === 'auto' ? (prefersDark ? 'dark' : 'light') : theme;
  syncAppliance();
}

function replaceText(node, value) {
  for (const child of [...node.childNodes]) if (child.nodeType === Node.TEXT_NODE) child.remove();
  node.prepend(document.createTextNode(value + (node.children.length ? ' ' : '')));
}

function applyLocale() {
  locale = resolveLocale(localeChoice === 'auto' ? navigator.language : localeChoice);
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.dataset.symbolic = String(symbolicLocale());
  const aboutButton = $('about');
  aboutButton.replaceChildren(symbol(symbolicLocale() ? 'globe' : 'gear'));
  let guide = document.querySelector('[data-token-guide]');
  if (locale === 'en-x-token') {
    if (!guide) {
      guide = element('div', undefined, 'token-guide');
      guide.dataset.tokenGuide = 'true';
      guide.append(symbol('globe'),element('span','Token ID UI: decode the displayed IDs using the project vocabulary v2.'),link('Token vocabulary on GitHub',TOKEN_VOCAB_URL));
      document.querySelector('.toolbar').after(guide);
    }
  } else guide?.remove();
  const set = (selector, key) => {
    const node = document.querySelector(selector);
    if (node.id === 'mode-inverse' || node.id === 'mode-normal') {
      let label=node.querySelector('.segment-label');
      if(!label){label=element('span',undefined,'segment-label');node.replaceChildren(label);}
      label.textContent=tr(key);
    } else node.textContent = tr(key);
    if (node.tagName === 'BUTTON') node.setAttribute('aria-label', accessibleText(key));
  };
  const attr = (selector, name, key) => document.querySelector(selector).setAttribute(name, name === 'aria-label' ? accessibleText(key) : tr(key));
  const controls = {
    '.pane-heading h1':'pantry', '.results-toolbar h1':'recipes',
    '.field-label':'addIngredient', '.group-header:nth-of-type(1)':'inPantry',
    '#sample':'sample', '#clear':'clear', '#mode-inverse':'missing', '#mode-normal':'available',
    '.list-heading span:first-child':'recipe', '#more':'more', '#close-dialog':'done',
    '#tab-pantry span':'pantry', '#tab-recipes span':'recipes',
    '#daily-challenge span':'dailyChallenge', '#random-challenge span':'randomChallenge',
    '#shopping-home span':'shoppingList'
  };
  // Group heading ordinal is defined by the two explicit groups, not DOM type order.
  delete controls['.group-header:nth-of-type(1)'];
  for (const [selector, key] of Object.entries(controls)) set(selector, key);
  $('daily-challenge').setAttribute('aria-label',accessibleText('dailyChallenge'));
  $('explore').setAttribute('aria-label',accessibleText('features'));
  $('explore').title=tr('features');
  $('fridges-home').setAttribute('aria-label',accessibleText('fridges'));
  $('shopping-home').setAttribute('aria-label',accessibleText('shoppingList'));
  $('random-challenge').setAttribute('aria-label',accessibleText('randomChallenge'));
  const group = document.querySelectorAll('.group-header');
  group[0].textContent = tr('inPantry');
  group[1].textContent = tr('filters');
  for (const [id, key] of [['country','country'], ['category','meal'], ['max-time','time']]) {
    document.querySelector('label[for="' + id + '"] span').textContent = tr(key);
  }
  for (const [selector, key] of [['#pantry-view','pantry'], ['#recipes-view','recipes'],
    ['#add','addMatching'], ['#theme','theme'], ['#about','settings'], ['.seg','ranking'],
    ['.tab-bar','sections'], ['#hero','selected']]) attr(selector,'aria-label',key);
  attr('#theme','title','theme');
  attr('#about','title','settings');
  if (symbolicLocale()) { $('about').setAttribute('title','Settings / Language'); $('about').setAttribute('aria-label','Settings / Language'); }
  for (const control of document.querySelectorAll('button[aria-label]')) if(symbolicLocale()) control.title=control.getAttribute('aria-label');
  attr('#search','placeholder','search');
  for (const [selector,key] of [['#search','search'],['#country','country'],['#category','meal'],['#max-time','time'],['#tab-pantry','pantry'],['#tab-recipes','recipes'],['#show-recipes','view']]) attr(selector,'aria-label',key);
  replaceText($('show-recipes'),tr('view'));
  const footer = document.querySelector('.sidebar-footer');
  for (const child of [...footer.childNodes]) if (child.nodeType === Node.TEXT_NODE) child.remove();
  footer.append(document.createTextNode(' ' + tr('stored')));

  const countryOptions = [...$('country').options];
  const categoryOptions = [...$('category').options];
  for (const option of countryOptions) option.textContent = option.value ? countryName(option.value) : tr('all');
  for (const option of categoryOptions) option.textContent = option.value ? mealName(option.value) : tr('all');
  for (const option of $('max-time').options) option.textContent = !option.value ? tr('any') :
    Number(option.value) < 120 ? minutes(option.value) : tr('hour',{n:2});
  $('total-dishes').textContent = tr('recipeCount',{n:data.recipes.length});
  $('country-count').textContent = tr('countryCount',{n:countryOptions.filter(option => option.value && option.value !== 'Origin unspecified').length});
  const meta = document.querySelector('.catalog-meta');
  for (const child of [...meta.childNodes]) if (child.nodeType === Node.TEXT_NODE) child.textContent = ' · ';
}

function populateFilters() {
  const countries = [...new Set(data.recipes.map(recipe => recipe.country))].sort();
  const categories = [...new Set(data.recipes.map(recipe => recipe.category))].sort();
  for (const country of countries) $('country').append(new Option(country, country));
  for (const category of categories) {
    const label = category[0].toUpperCase() + category.slice(1);
    $('category').append(new Option(label, category));
  }
  $('total-dishes').textContent = data.recipes.length;
  $('country-count').textContent = countries.length + ' countries';
  $('version').textContent = VERSION;
}


// Small presentation-only Simplified Chinese aliases. Unlike the source
// catalog these are not ingredient IDs, scoring inputs or dataset mutations.
const ZH_INGREDIENTS = Object.freeze({
  "chicken": "鸡肉",
  "chickenbones": "鸡骨架",
  "chickenstock": "鸡汤",
  "currysauce": "咖喱鸡酱",
  "doughegg": "制作酥皮的鸡蛋",
  "duck": "鸭肉或鸡肉",
  "egg": "鸡蛋",
  "eggforcream": "奶油馅用鸡蛋",
  "eggnoodles": "鸡蛋面",
  "eggsserve": "配餐鸡蛋",
  "eggwhite": "鸡蛋清",
  "eggyolk": "鸡蛋黄",
  "fillingeggs": "馅料用鸡蛋",
  "meat": "牛肉或鸡肉",
  "pate": "鸡肝酱",
  "whites": "鸡蛋清",
  "wings": "鸡翅",
  "yolks": "鸡蛋黄",
  "rice": "米饭",
  "tomato": "番茄",
  "milk": "牛奶",
  "bread": "面包",
  "garlic": "大蒜"
});
const ZH_RECIPES = Object.freeze({
  "murgh-makhani": "黄油鸡",
  "gong-bao-chicken": "宫保鸡丁",
  "chicken-biryani": "鸡肉香饭",
  "tagine-de-poulet": "腌柠檬鸡肉塔吉锅",
  "adobo": "菲式炖鸡",
  "jerk-chicken": "牙买加烤鸡",
  "hainanese-chicken-rice": "海南鸡饭",
  "yassa-poulet": "塞内加尔洋葱鸡",
  "hangi-style-chicken": "毛利式地炉烤鸡",
  "frango-piri-piri": "霹雳辣椒烤鸡"
});
function displayKun(text) {
  return locale === 'zh-Hans' && kunMode ? text.replaceAll('鸡','坤') : text;
}
function ingredientContent(item) {
  const canonical = catalog.records.get(item.id) || item;
  return content.localize(item.name, locale, 'name', {kun:kunMode, alias:locale==='zh-Hans' ? ZH_INGREDIENTS[canonical.id] : undefined});
}
// Natural-language selections never mix untranslated English into the recipe.
// Missing content is visibly unavailable; switching to English restores the source.
const CONTENT_NOTICES = {
  'zh-Hans':['食材名未翻译','菜名未翻译','用量未翻译','部分食谱尚未翻译。可切换至英语查看完整内容。','制作方法尚未完整翻译。请切换至英语查看完整步骤后再烹饪。'],
  'zh-Hant':['食材名稱尚未翻譯','菜名尚未翻譯','用量尚未翻譯','部分食譜尚未翻譯。可切換至英語查看完整內容。','烹飪方法尚未完整翻譯。請切換至英語查看完整步驟後再烹飪。'],
  ja:['食材名は未翻訳','料理名は未翻訳','分量は未翻訳','未翻訳のレシピがあります。全内容は英語に切り替えてください。','手順が未翻訳です。英語に切り替え、全手順を確認してから調理してください。'],
  ko:['재료명 미번역','요리명 미번역','분량 미번역','번역되지 않은 레시피가 있습니다. 전체 내용은 영어로 전환하세요.','조리법 번역이 완료되지 않았습니다. 영어로 전환하여 전체 조리법을 확인하세요.'],
  es:['Ingrediente sin traducir','Plato sin traducir','Cantidad sin traducir','Hay recetas sin traducir. Cambia al inglés para ver el contenido completo.','La traducción de las instrucciones no está completa. Cambia al inglés antes de cocinar.'],
  fr:['Ingrédient non traduit','Plat non traduit','Quantité non traduite','Certaines recettes ne sont pas traduites. Passez à l’anglais pour voir le contenu complet.','La traduction des instructions est incomplète. Passez à l’anglais avant de cuisiner.'],
  de:['Zutat nicht übersetzt','Gericht nicht übersetzt','Menge nicht übersetzt','Einige Rezepte sind nicht übersetzt. Für den vollständigen Inhalt auf Englisch wechseln.','Die Anleitung ist nicht vollständig übersetzt. Vor dem Kochen auf Englisch wechseln.'],
  pt:['Ingrediente não traduzido','Prato não traduzido','Quantidade não traduzida','Há receitas sem tradução. Mude para inglês para ver o conteúdo completo.','As instruções ainda não foram totalmente traduzidas. Mude para inglês antes de cozinhar.'],
  ru:['Название ингредиента не переведено','Название блюда не переведено','Количество не переведено','Некоторые рецепты не переведены. Для полного текста переключитесь на английский.','Инструкция переведена не полностью. Перед приготовлением переключитесь на английский.'],
  ar:['اسم المكوّن غير مترجم','اسم الطبق غير مترجم','الكمية غير مترجمة','بعض الوصفات غير مترجمة. انتقل إلى الإنجليزية لعرض النص الكامل.','تعليمات الطهي غير مترجمة بالكامل. انتقل إلى الإنجليزية قبل الطهي.'],
  hi:['सामग्री का नाम अनूदित नहीं','व्यंजन का नाम अनूदित नहीं','मात्रा अनूदित नहीं','कुछ व्यंजनों का अनुवाद बाकी है। पूरी सामग्री के लिए अंग्रेज़ी चुनें।','विधि पूरी तरह अनूदित नहीं है। खाना बनाने से पहले अंग्रेज़ी चुनें।'],
  id:['Nama bahan belum diterjemahkan','Nama hidangan belum diterjemahkan','Takaran belum diterjemahkan','Sebagian resep belum diterjemahkan. Beralih ke bahasa Inggris untuk melihat isi lengkap.','Petunjuk belum diterjemahkan seluruhnya. Beralih ke bahasa Inggris sebelum memasak.'],
  it:['Ingrediente non tradotto','Piatto non tradotto','Quantità non tradotta','Alcune ricette non sono tradotte. Passa all’inglese per vedere il contenuto completo.','Le istruzioni non sono tradotte completamente. Passa all’inglese prima di cucinare.'],
  tr:['Malzeme adı çevrilmedi','Yemek adı çevrilmedi','Miktar çevrilmedi','Bazı tarifler henüz çevrilmedi. Tam içeriği görmek için İngilizceye geçin.','Pişirme talimatları tümüyle çevrilmedi. Pişirmeden önce İngilizceye geçin.'],
  vi:['Tên nguyên liệu chưa dịch','Tên món chưa dịch','Định lượng chưa dịch','Một số công thức chưa được dịch. Chuyển sang tiếng Anh để xem đầy đủ.','Các bước chưa được dịch đầy đủ. Hãy chuyển sang tiếng Anh trước khi nấu.'],
  th:['ยังไม่แปลชื่อวัตถุดิบ','ยังไม่แปลชื่ออาหาร','ยังไม่แปลปริมาณ','บางสูตรยังไม่ได้แปล เปลี่ยนเป็นภาษาอังกฤษเพื่อดูเนื้อหาครบถ้วน','ขั้นตอนยังแปลไม่ครบ กรุณาเปลี่ยนเป็นภาษาอังกฤษก่อนปรุงอาหาร'],
  eo:['Ingredienco netradukita','Plado netradukita','Kvanto netradukita','Kelkaj receptoj ne estas tradukitaj. Elektu la anglan por la plena enhavo.','La instrukcioj ne estas plene tradukitaj. Elektu la anglan antaŭ kuiri.'],
  yue:['食材名未譯','菜名未譯','份量未譯','有啲食譜未譯，轉英文就睇到完整內容。','煮法未譯晒，煮之前請轉英文睇齊所有步驟。'],
  eu:['Osagaia itzuli gabe','Platera itzuli gabe','Kopurua itzuli gabe','Errezeta batzuk itzuli gabe daude. Hautatu ingelesa eduki osoa ikusteko.','Jarraibideak ez daude osorik itzulita. Hautatu ingelesa kozinatu aurretik.'],
  ga:['Comhábhar gan aistriú','Mias gan aistriú','Méid gan aistriú','Níl roinnt oidis aistrithe. Roghnaigh Béarla chun an t-ábhar iomlán a fheiceáil.','Níl na treoracha aistrithe go hiomlán. Roghnaigh Béarla roimh chócaireacht.']
};
const localizedNotice=()=>CONTENT_NOTICES[content.planFor(locale).base] || null;
const translatedOnly=()=>['translation','style','symbolic'].includes(content.planFor(locale).mode) && content.planFor(locale).base!=='en' && !!localizedNotice();
const ingredientOrdinals=new Map(data.catalog.map((item,i)=>[item.id,i+1]));
const recipeOrdinals=new Map(data.recipes.map((item,i)=>[item.id,i+1]));
function contentNotice(){
  if(!translatedOnly() || ['style','symbolic'].includes(content.planFor(locale).mode))return content.status(locale);
  return localizedNotice()[3];
}
function ingredientName(item) {
  const value=ingredientContent(item);
  return translatedOnly()&&value.fallback?localizedNotice()[0]+' #'+ingredientOrdinals.get(item.id):value.display;
}
function recipeContent(recipe) {
  return content.localize(recipe.name,locale,'name',{kun:kunMode,alias:locale==='zh-Hans'?ZH_RECIPES[recipe.id]:undefined});
}
function recipeName(recipe) {
 const value=recipeContent(recipe);
 return translatedOnly()&&value.fallback?localizedNotice()[1]+' #'+recipeOrdinals.get(recipe.id):value.display;
}
function chineseQuery(query) {return String(query).normalize('NFKC').trim().replaceAll('坤','鸡');}
function localizedNames(item) {
  const value=ingredientContent(item);
  const alias=locale==='zh-Hans'?ZH_INGREDIENTS[item.id]:null;
  return [value.display,value.baseText,alias,alias&&displayKun(alias)].filter(Boolean);
}
const catalogItems=[...catalog.records.values()];
function localizedExact(query) {
  if(catalog.records.has(String(query).trim())) return String(query).trim();
  if(locale === 'zh-Hans') {
    const q=chineseQuery(query);
    if(q==='鸡'||q==='鸡肉') return 'chicken';
    if(q==='鸡蛋') return 'egg';
  }
  return content.exactLocalized(catalogItems,query,localizedNames,catalog.exact);
}
function localizedSearch(query,limit=12) {
  if(locale==='en')return catalog.search(query,limit);
  return content.searchLocalized(catalogItems,query,limit,localizedNames,catalog.search);
}
function originalLine(parent,value) {
  if(!translatedOnly()&&!['style','symbolic'].includes(value.mode)&&value.display!==value.original)parent.append(element('span',value.original,'recipe-measure'));
  else if(value.fallback)parent.dataset.contentFallback='true';
}
function measureContent(item) {
  const raw=item.raw||[item.quantity,item.unit,item.note].filter(value=>value!=null&&value!=='').join(' ');
  if(!raw)return '';
  if(!translatedOnly()){
    if(item.raw)return content.localize(raw,locale,'measurement').display;
    return [item.quantity,item.unit&&content.localize(item.unit,locale,'measurement').display,item.note&&content.localize(item.note,locale,'measurement').display].filter(value=>value!=null&&value!=='').join(' ');
  }
  const direct=content.localize(raw,locale,'measurement');
  if(direct.translated)return direct.display;
  if(item.raw)return localizedNotice()[2];
  const unit=item.unit&&content.localize(item.unit,locale,'measurement');
  const note=item.note&&content.localize(item.note,locale,'measurement');
  // Never show an ambiguous bare quantity or omit an untranslated instruction.
  if(unit?.fallback||note?.fallback)return localizedNotice()[2];
  if(item.quantity!=null&&!/^[\d\s.,/½⅓⅔¼¾⅛⅜⅝⅞–-]+$/u.test(String(item.quantity)))return localizedNotice()[2];
  return [item.quantity,unit?.display,note?.display].filter(value=>value!=null&&value!=='').join(' ');
}
let contentLoadTicket=0;
function refreshContentLocale() {
  const ticket=++contentLoadTicket, requested=locale;
  content.loadLocale(requested).then(loaded=>{
    if(!loaded||ticket!==contentLoadTicket||locale!==requested)return;
    renderPantry();renderResults();
    const statusNode=document.querySelector('[data-content-status]');
    if(statusNode)statusNode.textContent=contentNotice();
    const detailsNode=$('dialog-body').dataset.recipeDetails;
    if($('dialog').open&&detailsNode){
      const row=results.find(item=>item.recipe.id===detailsNode) ||
        (lastDetailsRow?.recipe.id===detailsNode ? engine.evaluate(lastDetailsRow.recipe,pantry) : null);
      if(row)showDetails(row,true);
    }
  });
}
function renderSuggestions() {
  const query = $('search').value;
  $('search').removeAttribute('aria-invalid');
  const matches = localizedSearch(query, query.trim() ? 12 : 5)
    .filter(item => !pantry.has(item.id));
  const box = $('suggestions');
  box.dataset.idle = String(!query.trim() && pantry.size > 0);
  box.replaceChildren();

  if (!matches.length) {
    box.append(element('span', tr('noMatching'), 'empty-small'));
    return;
  }
  for (const item of matches) {
    const row = button('', 'suggestion', () => addIngredient(item.id));
    row.append(element('span', ingredientName(item)), element('small', tr('add')));
    box.append(row);
  }
}

// The scene can request explicitly performed actions, but the current app
// remains authoritative for canonical pantry state. Reject stale scene messages.
let applianceRevision=0;
function syncAppliance(feedback=''){
  const frame=document.querySelector('[data-appliance-scene]');
  if(!frame?.contentWindow)return;
  frame.title=accessibleText('pantry');
  const items=[...pantry].map(id=>{const name=ingredientName(catalog.records.get(id));return {id,name,remove:accessibleText('remove',{name})};});
  frame.contentWindow.postMessage({type:'fridge-scene-state',items,revision:++applianceRevision,feedback,holiday:globalThis.FridgeHoliday.store.state(new Date(),locale),labels:{pantry:tr('pantry'),fridge:tr('fridgeDefault'),view:tr('openPantry'),done:tr('done'),none:tr('none'),add:accessibleText('addIngredient'),cancel:accessibleText('cancelAction')},locale,dark:document.documentElement.dataset.theme==='dark'},'*');
}
window.addEventListener('message',event=>{
  const frame=document.querySelector('[data-appliance-scene]');
  if(!frame||event.source!==frame.contentWindow)return;
  const message=event.data;
  if(message?.type==='fridge-scene-ready'){syncAppliance();return;}
  if(message?.type!=='fridge-scene-action'||message.revision!==applianceRevision)return;
  if(message.action==='christmas-turkey'){if(globalThis.FridgeHoliday.store.claim())syncAppliance();return;}
  if(message.action==='add'){
    setView('pantry');const search=$('search');search.scrollIntoView({block:'center',behavior:'auto'});search.focus({preventScroll:true});return;
  }
  if(message.action==='remove'&&typeof message.id==='string'&&pantry.has(message.id)&&catalog.records.has(message.id)){
    const name=ingredientName(catalog.records.get(message.id));
    pantry.delete(message.id);pantryChanged('− '+name);
  }
});
function renderPantry(feedback='') {
  const chips = $('chips');
  chips.replaceChildren();
  $('pantry-count').textContent = locale === 'en' && pantry.size === 1 ? '1 item' : tr('items', { n: pantry.size });
  const activeFridge=stores.active();
  $('fridges-home').querySelector('span').textContent=stores.displayName(activeFridge,tr);
  document.querySelector('.pane-heading h1').textContent=activeFridge.name||tr('pantry');

  for (const id of pantry) {
    const name = ingredientName(catalog.records.get(id));
    const chip = element('span', undefined, 'chip');
    const remove = button('', '', () => {
      pantry.delete(id);
      pantryChanged();
    });
    remove.append(symbol('remove'));
    remove.setAttribute('aria-label', accessibleText('remove', { name }));
    chip.append(element('span', name), remove);
    chips.append(chip);
  }
  if (!pantry.size) {
    const empty = element('div', undefined, 'pantry-empty');
    empty.append(artwork('fridge'), element('span', tr('emptyPantry'), 'empty-small'));
    chips.append(empty);
  }
  $('clear').disabled = !pantry.size;
  renderSuggestions();
  syncAppliance(typeof feedback==='string'?feedback:'');
}

function pantryChanged(feedback='') {
  stores.saveActive(pantry);
  if(stores.active().id==='default')writeLocal(PANTRY_KEY, [...pantry]);
  shown = 12;
  selectedId = null;
  renderPantry(feedback);
  renderResults();
}

function addIngredient(id) {
  if (!catalog.records.has(id)) return;
  const fresh=!pantry.has(id);pantry.add(id);
  $('search').value = '';
  pantryChanged(fresh?'+ '+ingredientName(catalog.records.get(id)):'');
}

function addInput() {
  const query = $('search').value.trim();
  if (!query) { $('search').focus(); return; }
  const id = localizedExact(query);
  if (id) { addIngredient(id); return; }

  const matches = localizedSearch(query, 12).filter(item => !pantry.has(item.id));
  if (matches.length === 1) { addIngredient(matches[0].id); return; }
  const message = matches.length ? tr('choose') : tr('notFound');
  $('search').setAttribute('aria-invalid', String(!matches.length));
  $('suggestions').prepend(element('span', message, 'empty-small validation'));
}

function openDialog() {
  const dialog = $('dialog');
  dialogOpener = document.activeElement;
  dialog.showModal();
  const heading = $('dialog-body').querySelector('h2');
  if (heading) {
    heading.id = 'dialog-title';
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  $('dialog-body').scrollTop = 0;
}

function showDetails(row, refresh=false) {
  $('dialog').classList.remove('settings-screen');document.querySelector('.settings-back')?.remove();
  lastDetailsRow=row;
  const recipe = row.recipe;
  const releaseContent=['production','acceptance'].includes(globalThis.FR_CONTENT_MANIFEST?.releasePolicy);
  const sourceNeedsReview=releaseContent&&recipe.source?.machineTranslated===true;
  if(!refresh)globalThis.FridgeLibrary.record(recipe.id);
  const guide = globalThis.FridgeGuidance.guidanceFor(recipe,locale,recipeContent(recipe).baseText);
  const body = $('dialog-body');
  body.dataset.recipeDetails=recipe.id;
  const score = element('div', undefined, 'detail-score');
  const scoreVisual = element('div', undefined, 'plate-gauge');
  scoreVisual.append(scoreRing(activeScore(row)), element('strong', pct(activeScore(row))));
  const scoreCopy = element('div', undefined, 'detail-score-copy');
  scoreCopy.append(element('span', tr('detailScore', {a:pct(row.disappointment), b:pct(row.compatibility)})));
  score.append(scoreVisual, scoreCopy);
  body.replaceChildren(
    element('div', countryName(recipe.country) + ' / ' + mealName(recipe.category), 'inspector-label'),
    element('h2', recipeName(recipe)),
    element('p', recipe.minutes > 0 ? tr('detailsMeta', { n: recipe.minutes, m: row.total }) : minutes(recipe.minutes) + ' · ' + tr('ingredients') + ' (' + row.total + ')'),
    score,
    element('p',guide.allergyText,'recipe-allergy')
  );
  const reportAction=button('', 'hero-action report-action',()=>showDisappointmentReport(row));
  reportAction.dataset.reportAction='true';
  reportAction.append(symbol('share'),element('span',tr('shareReport')));
  const extras=element('div',undefined,'detail-extra-actions');
  const favorite=button('', 'hero-action',()=>{
    globalThis.FridgeLibrary.toggle(recipe.id);updateFavorite();
  });
  favorite.dataset.favoriteAction='true';
  function updateFavorite(){
    const on=globalThis.FridgeLibrary.isFavorite(recipe.id);
    favorite.textContent=tr(on?'removeFavorite':'addFavorite');favorite.setAttribute('aria-pressed',String(on));
  }
  updateFavorite();
  const missing=button(row.missing.length?tr('addMissing'):tr('noMissing'),'hero-action',()=>{
    stores.addMissing(row.missing.map(item=>item.id));stores.openShopping(extraContext());
  });
  missing.disabled=!row.missing.length;missing.dataset.addMissing='true';
  extras.append(favorite,missing,reportAction);
  body.querySelector('.detail-score').after(extras);
  originalLine(body.querySelector('h2'),recipeContent(recipe));
  if(contentNotice())body.append(element('p',contentNotice(),'recipe-source-note'));
  if (!sourceNeedsReview && recipe.servings != null && String(recipe.servings).trim()) {
    const servings=String(recipe.servings);
    const translated=content.localize(servings,locale,'measurement');
    if(!translatedOnly() || /^[\d\s./–-]+$/u.test(servings) || translated.translated)body.append(element('p',tr('servings')+': '+(translatedOnly()&&translated.translated?translated.display:servings)));
  }
  const amounts = new Map();
  for (const item of sourceNeedsReview?[]:(recipe.measurements || recipe.ingredients)) {
    const raw = item.raw || [item.quantity, item.unit, item.note].filter(value => value != null && value !== '').join(' ');
    const localized=measureContent(item);
    const measure=translatedOnly()||['style','symbolic'].includes(content.planFor(locale).mode)?localized:localized&&localized!==raw?localized+' — '+raw:raw;
    if (measure) {
      const existing = amounts.get(item.id) || [];
      existing.push(measure);
      amounts.set(item.id, existing);
    }
  }
  for (const [title, items] of [[tr('missing'), row.missing], [tr('matched'), row.have]]) {
    body.append(element('h3', title + ' (' + items.length + ')'));
    if (!items.length) { body.append(element('p', tr('none'))); continue; }
    const list = element('ul');
    for (const ingredient of items) {
      const li = element('li', ingredientName(ingredient));
      originalLine(li,ingredientContent(ingredient));
      const measure = amounts.get(ingredient.id);
      if (measure?.length) li.append(element('span', measure.join(' / '), 'recipe-measure'));
      list.append(li);
    }
    body.append(list);
  }
  const method = element('section', undefined, 'recipe-method');
  const methodHeading = element('h3', tr('cookingMethod'));
  methodHeading.tabIndex = -1;
  method.append(methodHeading);
  if (recipe.steps?.length) {
    const jump = button(tr('cookingMethod'), 'hero-action recipe-jump', () => {
      methodHeading.focus({preventScroll: true});
      methodHeading.scrollIntoView({block: 'start'});
    });
    body.querySelector('.detail-score').after(jump);
  }
  const blockedMethod=['symbolic','unsupported'].includes(content.planFor(locale).mode)
    ||sourceNeedsReview
    ||(releaseContent&&recipe.steps?.some(step=>content.localize(typeof step==='string'?step:step.text,locale,'step').blocked));
  const incompleteMethod=translatedOnly() && recipe.steps?.some(step=>{
    const text=typeof step==='string'?step:step.text;
    return text?.trim() && content.localize(text,locale,'step').fallback;
  });
  if(blockedMethod)method.append(element('p',content.cookingWarning(locale),'recipe-source-note'));
  else if(incompleteMethod)method.append(element('p',localizedNotice()[4],'recipe-source-note'));
  else if (Array.isArray(recipe.steps) && recipe.steps.length) {
    method.append(element('p', recipe.source?.machineTranslated
      ? (locale.startsWith('zh') ? '此食谱的步骤为第三方机器翻译，请结合原始食谱核对。' : translatedOnly()?localizedNotice()[3]:'These directions are a third-party machine translation; compare with the original recipe.')
      : content.planFor(locale).mode==='style' ? content.status(locale) : tr('sourceInstructions'), 'recipe-source-note'));
    const steps = element('ol', undefined, 'recipe-steps');
    for (const step of recipe.steps) {
      const text = typeof step === 'string' ? step : step.text;
      if (typeof text !== 'string' || !text.trim()) continue;
      const li = element('li');
      const localized=content.localize(text,locale,'step');
      li.append(element('span', localized.display));
      originalLine(li,localized);
      if (step.minutes > 0) li.append(element('small', minutes(step.minutes), 'recipe-step-time'));
      steps.append(li);
    }
    if (steps.children.length) method.append(steps);
    else method.append(element('p', tr('methodUnavailable')));
  } else method.append(element('p', tr('methodUnavailable')));
  const source = recipe.source || data.source;
  if (source) {
    const credit = element('p', [tr('recipeSource') + ': ' + (source.name || source.attribution || ''), source.attribution && source.attribution !== source.name ? source.attribution : '', source.license || '', source.url || '', source.historyUrl || ''].filter(Boolean).join(' · '), 'recipe-source-note');
    method.append(credit);
  }
  const video = element('section', undefined, 'recipe-method');
  video.append(element('h3', guide.videoTitle), element('p', guide.videoNote, 'recipe-source-note'));
  if (guide.curated) video.append(link(guide.curated.name,guide.curated.url));
  const videoLinks = element('div',undefined,'recipe-video-links');
  for (const item of guide.videoLinks) {
    const platform = link('',item.url);
    const tile = element('span',undefined,'recipe-brand-tile');
    tile.dataset.brand=item.icon;
    const badge = element('img', undefined, 'recipe-brand-icon');
    badge.src = 'brand-' + item.icon + '.svg';
    badge.alt = '';
    badge.setAttribute('aria-hidden','true');
    if (item.icon === 'tiktok' || item.icon === 'douyin') {
      badge.classList.add('recipe-light-brand');
      const darkBadge = badge.cloneNode();
      darkBadge.src = 'brand-' + item.icon + '-dark.svg';
      darkBadge.classList.remove('recipe-light-brand');
      darkBadge.classList.add('recipe-dark-brand');
      tile.append(darkBadge);
    }
    tile.prepend(badge);
    const indicator=symbol('chevron');
    indicator.setAttribute('class','recipe-link-indicator');
    platform.append(tile,element('span',item.name,'recipe-platform-name'),indicator);
    videoLinks.append(platform);
  }
  video.append(videoLinks);
  const safety = element('section',undefined,'recipe-method');
  safety.append(element('h3',guide.safetyTitle),element('p',guide.allergyText,'recipe-allergy'));
  for (const note of guide.safetyNotes) safety.append(element('p',note,'recipe-safety-note'));
  safety.append(element('h3',guide.sourceTitle));
  const safetyLinks=element('div',undefined,'links');
  for(const source of guide.sources) safetyLinks.append(link(source.name,source.url));
  safety.append(safetyLinks);
  body.append(method, video, safety, element('p', tr('nutrition')));
  if(!refresh){
    if(!$('dialog').open)openDialog();
    else {const title=body.querySelector('h2');title.id='dialog-title';title.tabIndex=-1;title.focus({preventScroll:true});body.scrollTop=0;}
  }
}

function renderEmpty(heading, description) {
  const node = element('div', undefined, 'empty');
  node.append(artwork(pantry.size ? 'setting' : 'fridge'), element('h3', heading), element('p', description));
  $('hero').replaceChildren(node);
}

function scoreRing(score) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('class', 'gauge-ring');
  svg.setAttribute('aria-hidden', 'true');
  for (const name of ['ring-track', 'ring-value']) {
    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('cx', '50');
    circle.setAttribute('cy', '50');
    circle.setAttribute('r', '45');
    circle.setAttribute('pathLength', '100');
    circle.setAttribute('class', name);
    if (name === 'ring-value') {
      circle.setAttribute('stroke-dasharray', '100');
      circle.setAttribute('stroke-dashoffset', String(100 - 100 * score));
    }
    svg.append(circle);
  }
  return svg;
}

function ingredientSection(label, items, matched = false) {
  const section = element('section', undefined, 'ingredient-section');
  section.append(element('h4', label + ' (' + items.length + ')'));
  if (!items.length) {
    section.append(element('p', tr('none'), 'empty-small'));
    return section;
  }
  const list = element('ul', undefined, 'ingredient-list' + (matched ? ' matched' : ''));
  for (const item of items) {
    const li = element('li');
    li.append(symbol(matched ? 'matched' : 'missing'), element('span', ingredientName(item)));
    list.append(li);
  }
  section.append(list);
  return section;
}

function heroCard(row) {
  const recipe = row.recipe;
  const node = element('article', undefined, 'hero');
  node.append(
    element('div', tr('selected'), 'inspector-label'),
    element('h3', recipeName(recipe)),
    element('p', countryName(recipe.country) + ' · ' + minutes(recipe.minutes), 'meta')
  );
  const summary = element('div', undefined, 'summary-row');
  const gauge = element('div', undefined, 'gauge plate-gauge');
  gauge.append(scoreRing(activeScore(row)), element('strong', pct(activeScore(row))), element('span', mode === 'inverse' ? tr('missing') : tr('matched')));
  const counts = element('div', undefined, 'summary-counts');
  for (const [title, value] of [[tr('required'), row.total], [tr('missing'), row.missing.length], [tr('available'), row.matched]]) {
    const line = element('span', title + '  ');
    line.append(element('strong', value));
    counts.append(line);
  }
  summary.append(gauge, counts);
  node.append(summary, button(tr('recipeDetails'), 'hero-action', () => showDetails(row)), ingredientSection(tr('missing'), row.missing), ingredientSection(tr('available'), row.have, true));
  return node;
}

function selectRecipe(row) {
  selectedId = row.recipe.id;
  if (compact.matches) {
    showDetails(row);
    return;
  }
  globalThis.FridgeLibrary.record(row.recipe.id);
  $('hero').replaceChildren(heroCard(row));
  $('hero').scrollTop = 0;
  for (const item of $('result-list').children) {
    const selected = item.dataset.recipe === selectedId;
    item.classList.toggle('is-selected', selected);
    item.setAttribute('aria-pressed', String(selected));
  }
}

function recipeCard(row, featured = false) {
  const card = button('', 'recipe-card', () => selectRecipe(row));
  const selected = row.recipe.id === selectedId;
  card.dataset.recipe = row.recipe.id;
  card.classList.toggle('is-featured', featured);
  card.classList.toggle('is-selected', selected);
  card.setAttribute('aria-pressed', String(selected));
  const body = element('div', undefined, 'recipe-row-main');
  body.append(element('h3', recipeName(row.recipe)), element('p', countryName(row.recipe.country) + ' · ' + minutes(row.recipe.minutes)));
  const score = element('div', undefined, 'recipe-row-score');
  if (featured) {
    const dial = element('div', undefined, 'featured-dial');
    dial.append(scoreRing(activeScore(row)), element('strong', pct(activeScore(row))));
    score.append(dial, element('small', tr('missingCount', {a:row.missing.length,b:row.total})));
    if (mode === 'inverse') score.append(element('small', tr('matched') + ' ' + pct(row.compatibility), 'featured-match'));
  } else {
    score.append(element('strong', pct(activeScore(row))), element('small', tr('missingCount', {a:row.missing.length,b:row.total})));
  }
  const arrow = element('span', undefined, 'chevron');
  arrow.append(symbol('chevron'));
  card.append(body, score, arrow);
  return card;
}

function setView(view) {
  document.body.dataset.view = view;
  for (const name of ['pantry', 'recipes']) {
    if (view === name) $('tab-' + name).setAttribute('aria-current', 'page');
    else $('tab-' + name).removeAttribute('aria-current');
  }
  if (compact.matches) window.scrollTo(0, 0);
}

function renderResults() {
  results = engine.rankRecipes(data.recipes, pantry, {
    mode,
    country: $('country').value,
    category: $('category').value,
    maxMinutes: Number($('max-time').value) || 0
  });
  $('hero').replaceChildren();
  $('result-list').replaceChildren();
  $('challenge-status').hidden=true;
  $('challenge-status').textContent='';
  $('more').hidden = true;
  $('score-column').textContent = mode === 'inverse' ? tr('missing') : tr('available');

  const isEmpty = !pantry.size || !results.length;
  $('recipes-view').dataset.empty = String(isEmpty);
  if (isEmpty) {
    const heading = !pantry.size ? tr('noPantry') : tr('noRecipes');
    const description = !pantry.size ? tr('addToPantry') : tr('adjust');
    $('status').textContent = description;
    renderEmpty(heading, description);
    const empty = element('div', undefined, 'empty');
    empty.append(artwork('setting'), element('h3', heading), element('p', description));
    if (!pantry.size) empty.append(button(tr('openPantry'), 'text-button', () => { setView('pantry'); $('search').focus(); }));
    $('result-list').append(empty);
    return;
  }

  const zero = results.filter(row => row.matched === 0).length;
  $('status').textContent = [tr('results', {n:results.length,m:zero}),contentNotice()].filter(Boolean).join(' · ');
  const visible = results.slice(0, shown);
  const selected = visible.find(row => row.recipe.id === selectedId) || visible[0];
  selectedId = selected.recipe.id;
  $('hero').append(heroCard(selected));
  $('hero').scrollTop = 0;
  visible.forEach((row,index) => $('result-list').append(recipeCard(row,index === 0)));
  $('more').hidden = results.length <= shown;
}



function showFeatures(){
  const body=settingsNavigation(tr('features'));
  const main=element('div',undefined,'preference-group explore-group');
  main.append(
    preferenceRow('library',tr('library'),'',()=>globalThis.FridgeLibrary.open(extraContext()),'library'),
    preferenceRow('shopping',tr('shoppingList'),'',()=>stores.openShopping(extraContext()),'shopping'),
    preferenceRow('globe',tr('atlas'),'',()=>globalThis.FridgeAtlas.open(extraContext()),'atlas'),
    preferenceRow('trophy',tr('achievements'),'',()=>globalThis.FridgeAchievements.open(extraContext()),'achievements'),
    preferenceRow('challenge',tr('advancedChallenge'),'',()=>globalThis.FridgeAchievements.openAdvanced(extraContext()),'advanced'),
    preferenceRow('fridge',tr('fridges'),stores.displayName(stores.active(),tr),()=>stores.openFridges(extraContext()),'fridges'),
    preferenceRow('score',tr('globalDisappointment'),'',showGlobalDisappointment,'global')
  );
  body.append(main);
}
function extraNavigate(title){
  const body=settingsNavigation(title,showFeatures);
  const back=document.querySelector('.settings-back');
  if(back){
    back.setAttribute('aria-label',accessibleText('features'));
    back.querySelector('span').textContent=tr('features');
  }
  return body;
}
function extraContext(){
  return {
    navigate:extraNavigate,t:tr,a:accessibleText,accessibleText,holiday:globalThis.FridgeHoliday.store.state(new Date(),locale),
    el:element,button,symbol,recipes:data.recipes,countryName,recipeName,
    ingredientName:id=>catalog.records.has(id)?ingredientName(catalog.records.get(id)):String(id),
    pantry:()=>new Set(pantry),
    evaluate:recipe=>engine.evaluate(recipe,pantry),
    challengeRows:()=>{
      const options=challengeOptions();
      return data.recipes.filter(recipe=>(!options.country||recipe.country===options.country)&&
        (!options.category||recipe.category===options.category)&&
        (!options.maxMinutes||(recipe.minutes>0&&recipe.minutes<=options.maxMinutes)))
        .map(recipe=>engine.evaluate(recipe,pantry));
    },
    onPantryChange:ids=>{pantry=new Set(ids);pantryChanged();},
    openRecipe:(recipe,options={})=>{
      const row=engine.evaluate(recipe,pantry);
      if(options.challenge)recordChallenge(row);
      showDetails(row);
    }
  };
}
function recordChallenge(row){
  if(row.total<=0)return;
  if(row.matched===0)globalThis.FridgeAchievements.record(row);
  // Per-day recipe event identity prevents a repeated challenge from producing
  // another global submission. A server can deduplicate but not prove the score.
  const key=globalThis.FridgeChallenges.localDay()+'|'+row.recipe.id;
  let event=globalEventHistory.find(item=>item.key===key);
  if(!event){
    const id=globalThis.crypto?.randomUUID?.();
    if(!id)return;
    event={key,eventId:id,scoreBasisPoints:Math.round(row.disappointment*10000),submitted:false};
    globalEventHistory.push(event);
    globalEventHistory=globalEventHistory.slice(-100);
  }else{
    globalEventHistory=globalEventHistory.filter(item=>item.key!==key);globalEventHistory.push(event);
  }
  latestGlobalEvent=event;writeLocal('fridge.globalEvents.v1',globalEventHistory);
}
function validateGlobalOrigin(value){
  try {
    const a=new URL(String(value).trim());
    if(a.protocol!=='https:'||a.username||a.password||a.search||a.hash||a.pathname!=='/'||a.origin.length>256)return null;
    return a.origin;
  }catch{return null;}
}
async function globalRequest(origin,path,body){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),8000);
  try{
    const res=await fetch(origin+path,{method:body?'POST':'GET',signal:controller.signal,
      credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
      ...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
    if(!res.ok)throw Error('HTTP '+res.status);
    const data=await res.json();
    if(!Number.isInteger(data.submissions)||data.submissions<0||
      (data.meanDisappointmentPercent!==null&&(!Number.isFinite(data.meanDisappointmentPercent)||data.meanDisappointmentPercent<0||data.meanDisappointmentPercent>100))||
      !Number.isFinite(data.totalDisappointmentPoints)||data.totalDisappointmentPoints<0)throw Error('Invalid aggregate');
    if(body&&!['accepted','duplicate'].includes(data.status))throw Error('Invalid submission receipt');
    return data;
  }finally{clearTimeout(timer);}
}
// Missing low-volume UTC buckets stay gaps, never zeroes or inferred values.
function normalizeCommunityTrend(raw){
  if(!Array.isArray(raw)||raw.length!==7)return null;
  let previous=null;
  const trend=[];
  for(const row of raw){
    if(!row||typeof row.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(row.day))return null;
    const time=Date.parse(row.day+'T00:00:00Z');
    if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==row.day||(previous!==null&&time-previous!==86400000))return null;
    previous=time;
    if(row.submissions===null&&row.meanDisappointmentPercent===null){trend.push({day:row.day,mean:null,count:null});continue;}
    if(!Number.isSafeInteger(row.submissions)||row.submissions<5||!Number.isFinite(row.meanDisappointmentPercent)||row.meanDisappointmentPercent<0||row.meanDisappointmentPercent>100)return null;
    trend.push({day:row.day,mean:row.meanDisappointmentPercent,count:row.submissions});
  }
  return trend;
}
function communityTrendView(host,raw){
  const trend=normalizeCommunityTrend(raw);
  host.replaceChildren(element('h3',tr('globalTrend')));
  if(!trend){host.append(element('p',tr('globalTrendUnavailable'),'global-meta'));return;}
  if(!trend.some(r=>r.mean!==null)){host.append(element('p',tr('globalTrendEmpty'),'global-meta'),element('p',tr('globalTrendGap'),'global-meta'));return;}
  const grid=element('div',undefined,'global-trend-grid');grid.setAttribute('role','list');
  for(const row of trend){
    const column=element('div',undefined,'global-trend-column');column.setAttribute('role','listitem');
    const amount=row.mean===null?'—':new Intl.NumberFormat(undefined,{maximumFractionDigits:1}).format(row.mean)+'%';
    column.setAttribute('aria-label',row.day+' · '+amount+(row.count===null?'':' · '+tr('globalCount',{n:row.count})));
    const track=element('span',undefined,'global-trend-track');
    if(row.mean!==null){const bar=element('span',undefined,'global-trend-fill');bar.style.height=row.mean+'%';track.append(bar);}
    else track.classList.add('global-trend-suppressed');
    column.append(element('span',amount,'global-trend-amount'),track,element('span',row.day.slice(5),'global-trend-date'));grid.append(column);
  }
  host.append(grid,element('p',tr('globalTrendGap'),'global-meta'));
}
function showGlobalDisappointment(){
  const body=extraNavigate(tr('globalDisappointment')), rows=data.recipes.map(recipe=>engine.evaluate(recipe,pantry));
  const index=rows.length?rows.reduce((sum,r)=>sum+r.disappointment,0)/rows.length:null;
  const personal=element('section',undefined,'global-personal');
  personal.append(element('h3',tr('globalPersonal')),element('strong',index===null?'—':pct(index),'global-value'),
    element('p',tr('recipeCount',{n:rows.length}),'global-meta'));
  const personalAtlas=button('', 'hero-action',()=>globalThis.FridgeAtlas.open(extraContext()));
  personalAtlas.append(symbol('globe'),element('span',tr('atlas')));personal.append(personalAtlas);
  const community=element('section',undefined,'global-community');
  const title=element('h3',tr('globalCommunity')),score=element('strong','—','global-value');
  const count=element('p',tr('globalOffline'),'global-meta'),points=element('p','','global-meta');
  const trend=element('div',undefined,'global-trend');
  const noMap=element('p',tr('globalMapUnavailable'),'global-meta global-map-unavailable');
  community.append(title,score,count,points,trend,noMap);
  trend.append(element('h3',tr('globalTrend')),element('p',tr('globalOffline'),'global-meta'));
  const contributions=element('section',undefined,'global-connection global-contributions');
  function renderContributions(){
    contributions.replaceChildren(element('h3',tr('globalContribution')),
      element('p',tr('globalSharedCount',{n:globalEventHistory.filter(event=>event.submitted===true).length}),'global-meta'));
    if(!globalEventHistory.length){contributions.append(element('p',tr('globalNoContribution'),'global-meta'));return;}
    const list=element('ol',undefined,'global-contribution-list');
    for(const event of globalEventHistory.slice(-7).reverse()){
      const row=element('li',undefined,'global-contribution-row');
      const day=event.key.split('|')[0];
      row.append(element('span',day),element('strong',pct(event.scoreBasisPoints/10000)),
        element('span',tr(event.submitted===true?'globalShared':'globalNotShared')));
      list.append(row);
    }
    contributions.append(list);
  }
  renderContributions();
  const input=document.createElement('input');input.type='url';input.placeholder='https://';input.value=globalServerOrigin;
  input.autocomplete='off';input.autocapitalize='none';input.className='global-server-input';input.setAttribute('aria-label',accessibleText('globalServer'));
  const field=element('label',undefined,'global-field');field.append(element('span',tr('globalServer')),input);
  const feedback=element('p','','feature-feedback-status');feedback.setAttribute('role','status');
  const consent=element('label',undefined,'feedback-diagnostics');
  const check=document.createElement('input');check.type='checkbox';consent.append(check,element('span',tr('globalOptIn')));
  const note=element('p',tr('globalConsent'),'feature-privacy');

  const actual=latestGlobalEvent?element('p',tr('detailScore',{a:(latestGlobalEvent.scoreBasisPoints/100)+'%',b:((10000-latestGlobalEvent.scoreBasisPoints)/100)+'%'}),'global-meta'):element('p',tr('challengeNone'),'global-meta');
  function applyStats(data){
    score.textContent=data.meanDisappointmentPercent===null?'—':data.meanDisappointmentPercent+'%';
    count.textContent=tr('globalCount',{n:data.submissions});
    points.textContent=tr('globalPoints',{n:data.totalDisappointmentPoints});
    communityTrendView(trend,data.trend);
  }
  async function refresh(){
    const endpoint=validateGlobalOrigin(input.value);
    if(!endpoint){feedback.textContent=tr('globalError');return;}
    globalServerOrigin=endpoint;writeLocal('fridge.globalServer.v1',endpoint);
    refreshButton.disabled=true;input.disabled=true;feedback.textContent='';updateSubmit();
    try{applyStats(await globalRequest(endpoint,'/v1/global'));}
    catch{feedback.textContent=tr('globalError');}
    finally{refreshButton.disabled=false;input.disabled=false;updateSubmit();}
  }
  const refreshButton=button(tr('globalRefresh'),'hero-action',refresh);
  const submit=button(tr('globalSubmit'),'primary',async()=>{
    const event=latestGlobalEvent,endpoint=validateGlobalOrigin(input.value);
    if(input.disabled||!check.checked||!event||event.submitted||!endpoint)return;
    submit.disabled=true;input.disabled=true;refreshButton.disabled=true;feedback.textContent='';
    try{
      const result=await globalRequest(endpoint,'/v1/challenge',{eventId:event.eventId,scoreBasisPoints:event.scoreBasisPoints});
      event.submitted=true;writeLocal('fridge.globalEvents.v1',globalEventHistory);
      applyStats(result);renderContributions();feedback.textContent=tr('globalSent');
    }catch{feedback.textContent=tr('globalError');}
    finally{input.disabled=false;refreshButton.disabled=false;updateSubmit();}
  });
  function updateSubmit(){submit.disabled=input.disabled||!check.checked||!latestGlobalEvent||latestGlobalEvent.submitted||!validateGlobalOrigin(input.value);}
  check.addEventListener('change',updateSubmit);
  input.addEventListener('input',()=>{
    check.checked=false;score.textContent='—';count.textContent=tr('globalOffline');points.textContent='';
    trend.replaceChildren(element('h3',tr('globalTrend')),element('p',tr('globalOffline'),'global-meta'));
    feedback.textContent='';updateSubmit();
  });updateSubmit();
  const settings=element('section',undefined,'global-connection');
  settings.append(field,refreshButton,note,consent,actual,submit,feedback);
  body.append(personal,community,contributions,settings);
}

function challengeOptions() {
  return {country:$('country').value,category:$('category').value,maxMinutes:Number($('max-time').value)||0};
}
function openChallenge(kind) {
  // An empty pantry has a mathematically valid 0% match for every recipe
  // with ingredients. The ordinary catalog's existing empty state is unchanged.
  const source=data.recipes;
  const eligible=pantry.size?results:engine.challengeRows(source,pantry,challengeOptions());
  const picker=globalThis.FridgeChallenges;
  const row=kind==='daily'?picker.daily(eligible):picker.random(eligible,lastChallengeId);
  const notice=$('challenge-status');
  if(!row){notice.textContent=tr('challengeNone');notice.hidden=false;return;}
  notice.hidden=true;
  if(kind==='random') lastChallengeId=row.recipe.id;
  recordChallenge(row);
  showDetails(row);
}
function reportValues(row) {
  const owned=[...pantry].map(id=>ingredientName(catalog.records.get(id))).filter(Boolean);
  return {
    name:recipeName(row.recipe),missing:pct(row.disappointment),matched:pct(row.compatibility),
    pantry:owned,pantryCount:pantry.size,matchedCount:row.matched,missingCount:row.missing.length,total:row.total,
    compatibility:row.total>0?row.matched/row.total:0,
    count:tr('missingCount',{a:row.missing.length,b:row.total})
  };
}
function reportText(values) {
  return ['Fridge of Disappointment',tr('shareReport'),values.name,
    tr('detailScore',{a:values.missing,b:values.matched}),
    tr('matched')+': '+values.matchedCount+'/'+values.total,
    values.count,tr('required')+': '+values.total,
    tr('reportIngredients')+': '+values.pantryCount+' · '+(values.pantry.join(' · ')||tr('none')),
    'https://github.com/nocoe-ohayo/fridge-of-disappointment'].join('\n');
}
function wrappedLines(ctx,text,width){
  const out=[];let line='';
  let parts;
  try{parts=[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(String(text))].map(s=>s.segment);}
  catch{parts=Array.from(String(text));}
  for(const part of parts){
    if(part==='\n'){out.push(line);line='';continue;}
    if(line&&ctx.measureText(line+part).width>width){out.push(line.trim());line=part.trimStart();}
    else line+=part;
  }
  if(line)out.push(line.trim());
  return out;
}
function makeReportCanvas(values) {
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)return null;
  const font='-apple-system,BlinkMacSystemFont,"PingFang SC","Segoe UI",sans-serif';
  const width=900,pad=64,max=width-pad*2,gap=38,column=(max-gap)/2;
  const paper='#fbf8f0',ink='#20231e',secondary='#565a50',rule='#d7d4c9',zeroInk='#8b302e';
  const rtl=document.documentElement.dir==='rtl',start=rtl?width-pad:pad;
  const stack=[];
  // Measure before fixing canvas height. Use grapheme-safe wrapping rather than
  // shrinking translated text beyond legibility. The full report can be copied.
  function lines(text,size,weight,w=max,cap=12){
    ctx.font=weight+' '+size+'px '+font;
    const all=wrappedLines(ctx,text,w);
    if(all.length<=cap)return all;
    const clipped=all.slice(0,cap),last=clipped[cap-1];
    let chars=Array.from(last);
    while(chars.length&&ctx.measureText(chars.join('')+'…').width>w)chars.pop();
    clipped[cap-1]=chars.join('')+'…';
    return clipped;
  }
  function addBlock(text,y,{size=30,weight=500,color=ink,step=size+12,w=max,cap=12,x=start,align=rtl?'right':'left'}={}){
    const ls=lines(text,size,weight,w,cap);
    stack.push(()=>{ctx.font=weight+' '+size+'px '+font;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='top';
      ls.forEach((line,i)=>ctx.fillText(line,x,y+i*step,w));});
    return y+Math.max(ls.length,1)*step;
  }
  function separator(y,dashed=false){
    stack.push(()=>{ctx.save();ctx.strokeStyle=rule;ctx.lineWidth=2;if(dashed)ctx.setLineDash([8,9]);
      ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(width-pad,y);ctx.stroke();ctx.restore();});
    return y;
  }
  let y=49;
  y=addBlock('FRIDGE OF DISAPPOINTMENT',y,{size:24,weight:650,color:secondary,step:34,cap:2});
  y=addBlock(tr('shareReport'),y+8,{size:43,weight:700,step:52,cap:3});
  separator(y+16,true);y+=48;
  y=addBlock(tr('recipe'),y,{size:29,weight:600,color:secondary,step:37,cap:3});
  y=addBlock(values.name,y+5,{size:53,weight:700,step:62,cap:5});
  separator(y+18);y+=57;
  // The strongest punchline is the truthful 0% match. Red is only a
  // visual flourish; the localized label and exact score convey the meaning.
  const perfect=values.total>0&&values.matchedCount===0;
  y=addBlock(tr('matched'),y,{size:31,weight:600,color:secondary,step:41,cap:3,x:width/2,align:'center'});
  y=addBlock(values.matched,y+2,{size:148,weight:750,color:perfect?zeroInk:ink,step:158,cap:1,x:width/2,align:'center'});
  const barY=y+13;
  // True matched ratio, not the rounded display string.
  stack.push(()=>{
    ctx.fillStyle=rule;ctx.fillRect(pad,barY,max,10);
    const filled=Math.max(0,Math.min(1,values.compatibility))*max;
    if(filled>0){ctx.fillStyle=ink;ctx.fillRect(rtl?width-pad-filled:pad,barY,filled,10);}
  });
  y=barY+48;
  const x1=start,x2=rtl?pad+column:pad+column+gap,fieldY=y;
  let a=addBlock(tr('missing'),fieldY,{size:28,weight:550,color:secondary,step:35,w:column,cap:4,x:x1});
  let b=addBlock(tr('required'),fieldY,{size:28,weight:550,color:secondary,step:35,w:column,cap:4,x:x2});
  const valueY=Math.max(a,b)+8;
  a=addBlock(values.missing,valueY,{size:62,weight:700,step:70,w:column,cap:1,x:x1});
  b=addBlock(String(values.total),valueY,{size:62,weight:700,step:70,w:column,cap:1,x:x2});
  y=Math.max(a,b)+6;
  let end=addBlock(values.count,y,{size:27,weight:500,color:secondary,step:35,w:column,cap:4,x:x1});
  end=Math.max(end,addBlock(tr('matched')+': '+values.matchedCount+'/'+values.total,y,{size:27,weight:500,color:secondary,step:35,w:column,cap:4,x:x2}));
  separator(end+22,true);y=end+54;
  y=addBlock(tr('reportIngredients')+' · '+values.pantryCount,y,{size:31,weight:650,step:39,cap:4});
  y=addBlock(values.pantry.join(' · ')||tr('none'),y+12,{size:30,weight:450,color:secondary,step:39,cap:12});
  separator(y+21,true);y+=52;
  y=addBlock('github.com/nocoe-ohayo/fridge-of-disappointment',y,{size:23,weight:500,color:secondary,step:32,cap:2});
  canvas.width=width;canvas.height=y+50;
  // White ticket stock with a tiny perforated edge, no fake order ID,
  // timestamp or ingredients. Every visible metric comes from the rank row.
  ctx.fillStyle='#e7e3d9';ctx.fillRect(0,0,width,canvas.height);
  ctx.fillStyle=paper;ctx.fillRect(16,0,width-32,canvas.height-22);
  ctx.beginPath();ctx.moveTo(16,canvas.height-22);
  for(let x=16;x<width-16;x+=18){
    ctx.lineTo(Math.min(x+9,width-16),canvas.height-10);
    ctx.lineTo(Math.min(x+18,width-16),canvas.height-22);
  }
  ctx.closePath();ctx.fill();
  ctx.strokeStyle=rule;ctx.lineWidth=1;ctx.strokeRect(16.5,0.5,width-33,canvas.height-23);
  ctx.direction=rtl?'rtl':'ltr';
  for(const draw of stack)draw();
  return canvas;
}
async function copyLocalText(text,status,container) {
  try{
    if(navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      status.textContent=tr('copied');return true;
    }
  }catch{}
  container?.querySelectorAll('.copy-fallback').forEach(node=>node.remove());
  const field=document.createElement('textarea');
  field.className='copy-fallback';field.value=text;field.readOnly=true;
  field.setAttribute('aria-label',tr('copyReport'));
  container?.append(field);field.select();
  try{
    if(document.execCommand('copy')){field.remove();status.textContent=tr('copied');return true;}
  }catch{}
  field.focus();field.select();return false;
}
function showDisappointmentReport(row) {
  const body=$('dialog-body'),dialog=$('dialog');
  delete body.dataset.recipeDetails;
  dialog.classList.remove('settings-screen');
  const heading=element('h2',tr('shareReport'));heading.id='dialog-title';heading.tabIndex=-1;
  const values=reportValues(row),text=reportText(values),canvas=makeReportCanvas(values);
  body.replaceChildren(heading);
  if(canvas){canvas.className='report-image';canvas.setAttribute('role','img');canvas.setAttribute('aria-label',text);body.append(canvas);}
  else body.append(element('p',text,'report-text'));
  const controls=element('div',undefined,'feature-button-group');
  const status=element('p','','feature-feedback-status');status.setAttribute('role','status');
  const copy=button(tr('copyReport'),'hero-action',()=>copyLocalText(text,status,body));copy.dataset.copyReport='true';
  controls.append(copy);
  if(canvas){
    const save=button(tr('saveReport'),'primary',()=>{
      const a=document.createElement('a');a.download='fridge-disappointment-report.png';a.href=canvas.toDataURL('image/png');
      if(globalThis.FridgeAndroidReport?.save(a.href))return;
      // Web Share is only invoked on this explicit user click.
      if(reportFile&&typeof navigator.share==='function'&&navigator.canShare?.({files:[reportFile]})){
        navigator.share({files:[reportFile],title:'Fridge of Disappointment'}).catch(error=>{
          if(error?.name!=='AbortError'){document.body.append(a);a.click();a.remove();}
        });
      }else{document.body.append(a);a.click();a.remove();}
    });
    save.dataset.saveReport='true';controls.append(save);
    let reportFile;
    if(canvas.toBlob&&typeof File==='function')canvas.toBlob(blob=>{
      if(blob)reportFile=new File([blob],'fridge-disappointment-report.png',{type:'image/png'});
    },'image/png');
  }
  const back=button(tr('closeReport'),'text-button',()=>{
    showDetails(row,true);
    const title=body.querySelector('h2');title.id='dialog-title';title.tabIndex=-1;title.focus({preventScroll:true});body.scrollTop=0;
  });
  controls.append(back);body.append(controls,status);
  body.scrollTop=0;heading.focus({preventScroll:true});
}
function showFeedback(){
  const body=settingsNavigation(tr('feedbackTitle'),showSettings);
  const wrap=element('div',undefined,'feedback-box');
  const note=element('p',tr('feedbackPrivacy'),'feature-privacy');
  const textarea=document.createElement('textarea');textarea.className='feedback-input';
  textarea.setAttribute('aria-label',accessibleText('feedbackPlaceholder'));
  textarea.placeholder=tr('feedbackPlaceholder');textarea.maxLength=2000;textarea.rows=6;textarea.value=feedbackDraft;
  textarea.addEventListener('input',()=>{feedbackDraft=textarea.value;copy.disabled=!feedbackDraft.trim();refreshIssue();});
  const diagnostics=element('label',undefined,'feedback-diagnostics');
  const check=document.createElement('input');check.type='checkbox';check.checked=feedbackWithDiagnostics;
  check.addEventListener('change',()=>{feedbackWithDiagnostics=check.checked;refreshIssue();});
  diagnostics.append(check,element('span',tr('feedbackDiagnostics')));
  const status=element('p','','feature-feedback-status');status.setAttribute('role','status');
  const feedbackText=()=>{
    const lines=[feedbackDraft.trim()];
    if(check.checked)lines.push('',tr('version')+': '+VERSION,tr('language')+': '+currentLanguageName());
    return lines.join('\n');
  };
  const copy=button(tr('copyFeedback'),'hero-action',()=>{
    if(!feedbackDraft.trim())return;
    copyLocalText(feedbackText(),status,wrap);
  });
  copy.disabled=!feedbackDraft.trim();copy.dataset.copyFeedback='true';
  const issues=link(tr('openIssues'),ISSUES);issues.className='feedback-issues primary';issues.dataset.openIssues='true';
  function refreshIssue(){
    const draft=feedbackDraft.trim();
    if(!draft){issues.href=ISSUES;issues.setAttribute('aria-disabled','true');issues.dataset.prefilled='false';status.textContent='';return;}
    issues.removeAttribute('aria-disabled');
    const title=Array.from(draft.split(/\r?\n/).find(line=>line.trim())?.trim()||'').slice(0,70).join('');
    const url=new URL(ISSUES);
    url.searchParams.set('title',title);
    url.searchParams.set('body',feedbackText());
    // Long feedback uses copy plus the blank issue composer. A GET request
    // has a practical length limit; never silently truncate the actual report.
    issues.href=url.href.length<=7000?url.href:ISSUES;
    issues.dataset.prefilled=String(url.href.length<=7000);
    status.textContent=url.href.length<=7000?'':tr('copyFeedback')+' → '+tr('openIssues');
  }
  issues.addEventListener('click',event=>{
    if(!feedbackDraft.trim()){event.preventDefault();textarea.focus();return;}
    if(issues.dataset.prefilled==='false')copyLocalText(feedbackText(),status,wrap);
  });
  refreshIssue();
  wrap.append(note,textarea,diagnostics,issues,copy,status);body.append(wrap);
}

function changeLocale(next) {
  localeChoice = next;
  writeLocal('fridge.locale', localeChoice);
  applyLocale();
  renderPantry();
  renderResults();
  showLanguagePicker();
  refreshContentLocale();
  globalThis.FridgeNewYearBridge.updateLocale(locale);
}


function showKunChoice() {
  const body=$('dialog-body');
  const heading=element('h2','是否将「鸡」更换为「坤」？');
  heading.id='dialog-title';
  heading.tabIndex=-1;
  const detail=element('p','可选文字彩蛋：仅替换简体中文中含鸡字的食材和食谱显示名称，原始数据及计算不变。');
  const yes=button('是','primary',()=>chooseKun(true));
  yes.dataset.kunChoice='yes';
  const no=button('否','text-button',()=>chooseKun(false));
  no.dataset.kunChoice='no';
  body.replaceChildren(heading, detail, yes, no);
  $('dialog-body').scrollTop=0;
  heading.focus({preventScroll:true});
}
function chooseKun(value) {
  kunMode=value;
  kunPromptSeen=true;
  writeLocal('fridge.kunPromptSeen',true);
  writeLocal('fridge.kun',value);
  changeLocale('zh-Hans');
  const body=$('dialog-body');
  const heading=element('h2',value?'！！！恭迎宗门新晋弟子！！！':'！！！逐出宗门！！！');
  heading.id='dialog-title';
  heading.tabIndex=-1;
  const illustration=document.createElement('img');
  illustration.className='kun-meme';
  illustration.src=value?'kun-welcome.svg':'kun-exile.svg';
  illustration.alt=value?'原创篮球梗图：举球庆祝，彩纸飞舞':'原创篮球梗图：抱球震惊，红色警戒线';
  const caption=element('p',value?'iKun 入门考核通过，坤门永存！':'纯玩梗啦，别当真。简体中文照常使用。');
  const proceed=button('继续','primary',()=>showLanguagePicker());
  proceed.dataset.kunContinue='true';
  body.replaceChildren(heading,illustration,caption,proceed);
  $('dialog-body').scrollTop=0;
  heading.focus({preventScroll:true});
}

function showParodyNotice(next) {
  const body = $('dialog-body');
  const heading = element('h2', 'Language notice / 语言免责声明');
  heading.id = 'dialog-title';
  heading.tabIndex = -1;
  const english = element('p', 'This optional language is fictional stylistic parody. It is not affiliated with, endorsed by, or a statement about any person, organisation, nationality, or culture. It is not real news or commentary and is not intended to demean or offend anyone. You can switch back at any time.');
  const chinese = element('p', '本语言为原创虚构风格戏仿，不代表任何真实个人、机构、国籍或群体，与相关主体无官方关联或背书，也不是真实新闻或赛事报道。无意贬低或冒犯任何人。你可以随时切回其他语言。');
  const accept = button('Continue / 继续', 'primary', () => changeLocale(next));
  accept.dataset.confirmLocale = 'true';
  const cancel = button('Cancel / 取消', 'text-button', () => showLanguagePicker());
  cancel.dataset.cancelLocale = 'true';
  if(next === 'en-x-xqc') {
    const warning = element('p','Content notice / 内容提示：This fictional streamer-style parody includes mild profanity and exaggerated, urgent demands. 本语言为虚构主播式戏仿，含轻度粗口和夸张的催工语气。');
    body.replaceChildren(heading, english, chinese, warning, accept, cancel);
  } else body.replaceChildren(heading, english, chinese, accept, cancel);
  $('dialog-body').scrollTop = 0;
  heading.focus({ preventScroll:true });
}

// The modal's top layer can prevent WebKit/Chromium from sampling the actual
// page behind it. Keep a separately composited live blur at the exact sheet
// bounds, beneath the modal. No screenshot or duplicate app content.
function bindSettingsLens(){
  const dialog=$('dialog'),lens=document.createElement('div');
  lens.className='settings-live-lens';lens.setAttribute('aria-hidden','true');
  lens.inert=true;lens.hidden=true;dialog.before(lens);
  const reduced=matchMedia('(prefers-reduced-transparency: reduce)'),forced=matchMedia('(forced-colors: active)');
  const supported=CSS.supports('backdrop-filter','blur(1px)')||CSS.supports('-webkit-backdrop-filter','blur(1px)');
  let frame=0,until=0,previous='';
  function draw(now){
    frame=0;
    const active=supported&&!reduced.matches&&!forced.matches&&dialog.open&&dialog.classList.contains('settings-screen');
    if(!active){lens.hidden=true;delete dialog.dataset.liveLens;previous='';until=0;return;}
    const r=dialog.getBoundingClientRect(),computed=getComputedStyle(dialog),radius=computed.borderRadius;
    const key=[r.left,r.top,r.width,r.height].map(n=>Math.round(n*100)/100).join('|')+'|'+radius;
    if(key!==previous){Object.assign(lens.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',borderRadius:radius});previous=key;}
    lens.hidden=false;dialog.dataset.liveLens='true';
    if(now<until)frame=requestAnimationFrame(draw);
  }
  function sync(animated=false){
    if(animated===true)until=Math.max(until,performance.now()+360);
    if(!frame)frame=requestAnimationFrame(draw);
  }
  new MutationObserver(()=>sync(true)).observe(dialog,{attributes:true,attributeFilter:['open','class','style']});
  if('ResizeObserver' in window)new ResizeObserver(()=>sync()).observe(dialog);
  window.addEventListener('resize',()=>sync(true));window.visualViewport?.addEventListener('resize',()=>sync(true));
  window.visualViewport?.addEventListener('scroll',()=>sync());
  reduced.addEventListener?.('change',()=>sync());forced.addEventListener?.('change',()=>sync());
  dialog.addEventListener('close',()=>{lens.hidden=true;delete dialog.dataset.liveLens;previous='';until=0;});
}
// Native-style pull down. iOS WebKit can cancel pointer events when its
// scroll recognizer wins, so actual touch input uses non-passive touch moves.
// Short root menus accept a swipe anywhere; long pages retain normal scrolling.
function bindSheetDrag(){
  const dialog=$('dialog'),body=$('dialog-body'),grabber=dialog.querySelector('.dialog-grabber');
  let gesture=null, timer=0, suppressClickUntil=0, settling=false, settleListener=null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function reset(){
    clearTimeout(timer);timer=0;gesture=null;settling=false;
    if(settleListener){dialog.removeEventListener('transitionend',settleListener);settleListener=null;}
    delete dialog.dataset.sheetDragging;delete dialog.dataset.sheetInteracted;delete dialog.dataset.sheetSettling;dialog.style.transition='';dialog.style.transform='';dialog.style.removeProperty('--sheet-backdrop-opacity');dialog.style.removeProperty('--sheet-pull');dialog.style.removeProperty('--sheet-light-x');
    suppressClickUntil=0;
  }
  function eligible(target){
    if(!dialog.open||settling||!(target instanceof Element))return false;
    if(target.closest('input, textarea, select, [contenteditable], #close-dialog, .settings-back, .atlas-map'))return false;
    if(target.closest('.dialog-grabber'))return true;
    if(!dialog.classList.contains('settings-screen'))return false;
    // Scrollable content must not dismiss while already scrolled down.
    return !body.contains(target)||body.scrollTop<=1;
  }
  function begin(kind,id,x,y,target){
    if(gesture||!eligible(target))return false;
    gesture={kind,id,x,y,bounds:dialog.getBoundingClientRect(),started:performance.now(),lastY:y,lastAt:performance.now(),velocity:0,dy:0,dragging:false,handle:!!target.closest('.dialog-grabber'),scrollable:body.scrollHeight>body.clientHeight+2&&body.contains(target)};
    return true;
  }
  function move(x,y,event){
    if(!gesture)return;
    const dx=x-gesture.x,delta=y-gesture.y;
    if(!gesture.dragging){
      if(Math.abs(dx)>9&&Math.abs(dx)>Math.abs(delta)||delta<-8){gesture=null;return;}
      if(delta<6)return;
      gesture.dragging=true;dialog.dataset.sheetInteracted='true';dialog.dataset.sheetDragging='true';dialog.style.transition='none';
    }
    // If scrolling has already won after the first touch, don't move both surfaces.
    if(gesture.scrollable&&body.scrollTop>1&&!gesture.handle){finish(true);return;}
    if(event.cancelable)event.preventDefault();
    const time=performance.now();
    if(time>gesture.lastAt)gesture.velocity=(y-gesture.lastY)/(time-gesture.lastAt);
    gesture.lastY=y;gesture.lastAt=time;
    gesture.dy=Math.max(0,delta);
    if(dialog.classList.contains('settings-screen')&&!reduced.matches){
      // Viscous glass: geometry follows the finger immediately with a small
      // amount of soft, bounded deformation; no oscillation or spring.
      const pull=1-Math.exp(-gesture.dy/76);
      const sx=1-.021*pull,sy=1+.014*pull;
      const lateral=Math.max(-4,Math.min(4,dx*.04))*pull;
      dialog.style.transform='translate3d('+lateral.toFixed(2)+'px,'+Math.round(gesture.dy)+'px,0) scale('+sx.toFixed(4)+','+sy.toFixed(4)+')';
      dialog.style.setProperty('--sheet-pull',pull.toFixed(4));
      const pos=Math.max(8,Math.min(92,(x-gesture.bounds.left)/Math.max(1,gesture.bounds.width)*100));
      dialog.style.setProperty('--sheet-light-x',pos.toFixed(1)+'%');
    }else dialog.style.transform='translate3d(0,'+Math.round(gesture.dy)+'px,0)';
    dialog.style.setProperty('--sheet-backdrop-opacity',String(Math.max(0,1-gesture.dy/Math.max(1,dialog.offsetHeight))));
  }
  function finish(cancelled){
    if(!gesture)return;
    const g=gesture;gesture=null;
    if(!g.dragging)return;
    suppressClickUntil=performance.now()+450;
    // A short fast flick or an intentional pull closes; a small tug springs back.
    const recent=performance.now()-g.lastAt<100;
    const close=!cancelled&&(g.dy>78||(g.dy>28&&recent&&g.velocity>.55));
    // Never re-enable the opening keyframes during the same presentation.
    // WebKit otherwise restarts sheet-in at y=0 as soon as dragging ends.
    // Commit the finger's last rendered transform before starting the slide.
    const bounds=dialog.getBoundingClientRect();
    delete dialog.dataset.sheetDragging;
    function complete(){
      clearTimeout(timer);timer=0;settling=false;
      if(settleListener){dialog.removeEventListener('transitionend',settleListener);settleListener=null;}
      if(close&&dialog.open){
        // Close the top layer BEFORE clearing the transform, so even on a
        // slow frame the sheet can never flash back at its starting point.
        dialog.close();
        const lens=document.querySelector('.settings-live-lens');
        if(lens)lens.hidden=true;
        delete dialog.dataset.liveLens;
        reset();
      }else{
        delete dialog.dataset.sheetSettling;
        dialog.style.transition='';dialog.style.transform='';
        dialog.style.removeProperty('--sheet-backdrop-opacity');dialog.style.removeProperty('--sheet-pull');dialog.style.removeProperty('--sheet-light-x');
      }
    }
    if(reduced.matches){complete();return;}
    settling=true;dialog.dataset.sheetSettling=close?'closing':'returning';
    const duration=close?220:250;
    dialog.style.transition='transform '+duration+'ms cubic-bezier(.22,.72,.25,1), border-radius '+duration+'ms ease-out';
    dialog.style.transform=close?'translate3d(0,'+Math.ceil(Math.max(bounds.height+48,g.dy+48))+'px,0)':'translate3d(0,0,0)';
    dialog.style.setProperty('--sheet-backdrop-opacity',close?'0':'1');
    dialog.style.setProperty('--sheet-pull','0');
    settleListener=event=>{
      if(event.target!==dialog||event.propertyName!=='transform')return;
      complete();
    };
    dialog.addEventListener('transitionend',settleListener);
    timer=setTimeout(complete,duration+100);
  }
  // Touch events retain the Safari gesture even when pointer capture is lost.
  dialog.addEventListener('touchstart',e=>{
    if(e.touches.length!==1){finish(true);return;}
    const t=e.changedTouches[0];if(t)begin('touch',t.identifier,t.clientX,t.clientY,e.target);
  },{passive:true,capture:true});
  dialog.addEventListener('touchmove',e=>{
    if(gesture?.kind!=='touch')return;
    if(e.touches.length!==1){finish(true);return;}
    const t=Array.from(e.touches).find(v=>v.identifier===gesture.id);
    if(t)move(t.clientX,t.clientY,e);
  },{passive:false,capture:true});
  dialog.addEventListener('touchend',e=>{
    if(gesture?.kind==='touch'&&Array.from(e.changedTouches).some(t=>t.identifier===gesture.id)){if(gesture.dragging&&e.cancelable)e.preventDefault();finish(false);}
  },{passive:false,capture:true});
  dialog.addEventListener('touchcancel',()=>{if(gesture?.kind==='touch')finish(true);},{capture:true});
  dialog.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||e.button!==0)return;
    if(begin('pointer',e.pointerId,e.clientX,e.clientY,e.target)&&e.target.closest('.dialog-grabber')){
      try{grabber.setPointerCapture(e.pointerId);}catch{}
    }
  });
  window.addEventListener('pointermove',e=>{if(gesture?.kind==='pointer'&&gesture.id===e.pointerId)move(e.clientX,e.clientY,e);},{passive:false});
  window.addEventListener('pointerup',e=>{if(gesture?.kind==='pointer'&&gesture.id===e.pointerId)finish(false);});
  window.addEventListener('pointercancel',e=>{if(gesture?.kind==='pointer'&&gesture.id===e.pointerId)finish(true);});
  dialog.addEventListener('click',e=>{if(e.detail!==0&&performance.now()<suppressClickUntil){e.preventDefault();e.stopImmediatePropagation();}},{capture:true});
  dialog.addEventListener('close',reset);
  // For non-scrolling root menus reserve the touch gesture from the very
  // first contact. Long child pages keep the browser's native scroll physics.
  let sizing=0;
  function syncScrollable(){
    if(sizing)return;
    sizing=requestAnimationFrame(()=>{
      sizing=0;
      dialog.dataset.sheetScrollable=String(body.scrollHeight>body.clientHeight+2);
    });
  }
  if('ResizeObserver' in window)new ResizeObserver(syncScrollable).observe(body);
  new MutationObserver(syncScrollable).observe(body,{childList:true,subtree:true});
  // No stale transform when navigating into a new sheet or resizing the viewport.
  new MutationObserver(()=>{if(!dialog.open||!dialog.classList.contains('settings-screen')&&gesture&&!gesture.handle)reset();syncScrollable();}).observe(dialog,{attributes:true,attributeFilter:['open','class']});
  window.addEventListener('orientationchange',()=>{if(gesture)finish(true);});
}
function settingsNavigation(title, backAction=null){
  const dialog=$('dialog'),body=$('dialog-body');
  dialog.classList.add('settings-screen');
  dialog.classList.toggle('settings-root',!backAction);
  delete body.dataset.recipeDetails;
  document.querySelector('.settings-back')?.remove();
  if(backAction){
    const back=button('', 'settings-back',backAction);
    back.setAttribute('aria-label',tr('settings'));
    const icon=symbol('chevron');icon.classList.add('settings-back-icon');
    back.append(icon,element('span',tr('settings')));
    dialog.querySelector('.dialog-header').prepend(back);
  }
  const heading=element('h2',title,'settings-title');heading.id='dialog-title';heading.tabIndex=-1;
  body.replaceChildren(heading);
  if(!dialog.open)openDialog();
  else {body.scrollTop=0;heading.focus({preventScroll:true});}
  return body;
}
function preferenceRow(icon,label,value,action,id){
  const node=button('', 'preference-row',action);
  if(id)node.dataset.preference=id;
  const leading=element('span',undefined,'preference-icon');leading.append(symbol(icon));
  node.append(leading,element('span',label,'preference-label'));
  if(value)node.append(element('span',value,'preference-value'));
  node.append(symbol('chevron'));
  return node;
}
function currentLanguageName(){return localeChoice==='auto'?tr('system'):(LOCALE_NAMES[localeChoice]||LOCALE_NAMES.en);}
function showSettings(){
  const body=settingsNavigation(tr('settings'));
  const group=element('div',undefined,'preference-group');
  const appearanceLabel=theme==='auto'?tr('system'):tr(theme==='dark'?'dark':'light');
  group.append(preferenceRow('globe',tr('language'),currentLanguageName(),showLanguagePicker,'language'),
    preferenceRow('appearance',tr('appearance'),appearanceLabel,showAppearance,'appearance'));
  body.append(group);
  if(locale==='zh-Hans'){
    const extras=element('div',undefined,'preference-group');
    const row=preferenceRow('gear','鸡 / 坤',kunMode?'已启用':'未启用',()=>{
      kunMode=!kunMode;kunPromptSeen=true;
      writeLocal('fridge.kun',kunMode);writeLocal('fridge.kunPromptSeen',true);
      renderPantry();renderResults();showSettings();refreshContentLocale();
    },'kun');
    row.dataset.kunSettings='true';extras.append(row);body.append(extras);
  }
  const newYearGroup=element('div',undefined,'preference-group');
  const copy=globalThis.FridgeNewYear.copy(locale),reminder=globalThis.FridgeNewYearBridge.state();
  const label=reminder.platform==='android'?(reminder.exact?'01/01 · 00:00':'01/01 · 00:00 ~'):'01/01 · 00:00';
  const item=element('label',undefined,'preference-row');
  const icon=element('span','🎆','preference-icon'); const text=element('span',copy.setting,'preference-label');
  const toggle=element('input');toggle.type='checkbox';toggle.checked=reminder.enabled;toggle.disabled=reminder.ready===false;toggle.style.accentColor='var(--accent)';
  toggle.setAttribute('aria-label',copy.setting);toggle.dataset.newyearToggle='true';
  toggle.addEventListener('change',()=>{globalThis.FridgeNewYearBridge.setEnabled(toggle.checked,locale).catch(()=>{toggle.checked=false})});
  item.append(icon,text,element('small',label,'preference-value'),toggle);newYearGroup.append(item);
  const note=locale.startsWith('zh')?(reminder.platform==='android'?'系统通知权限须允许。系统省电可能延迟；精确闹钟获准时尽量准时。':'应用运行时提醒；完全关闭可能收不到。'):(reminder.platform==='android'?'Notification permission required; power saving can delay delivery.':'While the app is running; may not arrive if fully closed.');
  newYearGroup.append(element('p',note,'settings-note'));
  if(reminder.platform==='android'&&reminder.enabled&&!reminder.exact)newYearGroup.append(button(locale.startsWith('zh')?'允许精确闹钟':'Enable exact alarm','text-button',()=>globalThis.FridgeNewYearBridge.requestExact()));
  body.append(newYearGroup);
  const aboutGroup=element('div',undefined,'preference-group');
  aboutGroup.append(preferenceRow('feedback',tr('feedback'),'',showFeedback,'feedback'),
    preferenceRow('info',tr('about'),'',showAboutDetails,'about'));body.append(aboutGroup);
  const releaseGroup=element('div',undefined,'preference-group release-group');
  const versionRow=element('div',undefined,'preference-row version-row');
  versionRow.append(element('span',tr('version'),'preference-label'),element('span',VERSION,'preference-value'));
  const updateRow=link('',RELEASES);updateRow.className='preference-row update-row';
  const updateIcon=element('span',undefined,'preference-icon');updateIcon.append(symbol('info'));
  updateRow.append(updateIcon,element('span',tr('updates'),'preference-label'),symbol('chevron'));
  releaseGroup.append(versionRow,updateRow);body.append(releaseGroup);
}
function showAppearance(){
  const body=settingsNavigation(tr('appearance'),showSettings);
  const group=element('div',undefined,'preference-group');
  for(const [value,key] of [['auto','system'],['light','light'],['dark','dark']]){
    const row=button('', 'preference-choice',()=>{theme=value;writeLocal('fridge.theme',theme);applyTheme();showAppearance();});
    row.dataset.themeChoice=value;row.setAttribute('aria-pressed',String(theme===value));
    row.append(element('span',tr(key)));
    if(theme===value)row.append(symbol('matched'));
    group.append(row);
  }
  body.append(group);
}
function showLanguagePicker(){
  const body=settingsNavigation(tr('language'),showSettings);
  const searchBar=element('div',undefined,'language-search-bar');
  const field=element('div',undefined,'language-search-field');field.append(symbol('search'));
  const input=document.createElement('input');
  input.type='search';input.className='language-search';input.dataset.localeSearch='true';
  input.setAttribute('aria-label',tr('searchLanguages'));input.placeholder=tr('searchLanguages');input.autocomplete='off';input.spellcheck=false;
  const list=element('div',undefined,'preference-group language-choices');list.dataset.localePicker='true';list.setAttribute('aria-label',accessibleText('language'));
  const populate=()=>{
    const q=input.value.trim();list.replaceChildren();
    for(const id of ['en','auto',...languageOrder.slice(1)]){
      if(q&&(id==='auto'?!('system default auto '+tr('system')).toLowerCase().includes(q.toLowerCase()):!matchesLocale(id,q)))continue;
      const active=(localeChoice===id),title=id==='auto'?tr('system'):LOCALE_NAMES[id];
      const row=button('', 'preference-choice',()=>{if(id==='zh-Hans'&&!kunPromptSeen)showKunChoice();else if(id!=='zh-Hans'&&PARODY_NOTICE_IDS.includes(id))showParodyNotice(id);else changeLocale(id);});
      row.dataset.localeId=id;row.setAttribute('aria-pressed',String(active));
      if(id.endsWith('-x-nacho'))row.dataset.featured='true';
      row.append(element('span',title));if(active)row.append(symbol('matched'));list.append(row);
    }
    if(!list.children.length){const p=element('p',tr('noLanguages'),'language-empty');p.dataset.noLanguages='true';list.append(p);}
    searchBar.dataset.query=String(!!q);clear.hidden=!q;
  };
  const clear=button('', 'language-clear',()=>{input.value='';populate();input.focus();});
  clear.setAttribute('aria-label',tr('clearSearch'));clear.append(symbol('remove'));
  const cancel=button('', 'language-cancel',()=>{input.value='';populate();input.blur();});
  cancel.setAttribute('aria-label',tr('cancelSearch'));cancel.append(symbol('remove'));
  field.append(input,clear);searchBar.append(field,cancel);body.append(searchBar,list);
  input.addEventListener('input',populate);
  input.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();input.value='';populate();input.blur();}});
  populate();
  if(contentNotice()){const note=element('p',contentNotice(),'recipe-source-note');note.dataset.contentStatus='true';body.append(note);}
}
function showAboutDetails(){
  const body=settingsNavigation(tr('about'),showSettings);
  const information=element('div',undefined,'preference-group about-information');
  information.append(element('h3','Fridge of Disappointment'),element('p',tr('version')+' '+VERSION),element('p',tr('aboutText')),
    element('p',tr('data')+': '+data.source.name+' '+data.source.version+'. '+data.source.attribution+'. '+data.source.license+'.'));
  for(const source of data.sources||[])if(source.url!==data.source.url)information.append(element('p',[source.name,source.attribution,source.license,source.url].filter(Boolean).join(' · '),'recipe-source-note'));
  const links=element('div',undefined,'links');links.append(link(tr('dataset'),data.source.url),link(tr('license'),data.source.licenseUrl),link(tr('updates'),RELEASES));
  information.append(links,element('p',tr('manualUpdate')),element('p',tr('catalogNote')));
  if(locale==='en-x-token')information.append(link('Token vocabulary v2 (GitHub)',TOKEN_VOCAB_URL));
  body.append(information);
}
function bindEvents() {
  bindSettingsLens();
  $('tab-pantry').onclick = () => setView('pantry');
  $('tab-recipes').onclick = () => setView('recipes');
  $('show-recipes').onclick = () => setView('recipes');
  setView(pantry.size ? 'recipes' : 'pantry');
  $('explore').onclick = showFeatures;
  $('fridges-home').onclick = () => stores.openFridges(extraContext());
  $('shopping-home').onclick = () => stores.openShopping(extraContext());
  $('daily-challenge').onclick = () => openChallenge('daily');
  $('random-challenge').onclick = () => openChallenge('random');
  $('theme').onclick = () => {
    theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    writeLocal('fridge.theme', theme);
    applyTheme();
  };
  $('search').addEventListener('input', renderSuggestions);
  $('search').onkeydown = event => {
    if (event.key === 'Enter') { event.preventDefault(); addInput(); }
  };
  $('add').onclick = addInput;
  $('sample').onclick = () => {
    pantry = new Set(SAMPLE.filter(id => catalog.records.has(id)));
    pantryChanged();
    if (compact.matches) setView('recipes');
  };
  $('clear').onclick = () => { pantry.clear(); pantryChanged(); };
  for (const id of ['country', 'category', 'max-time']) $(id).onchange = () => { shown = 12; selectedId = null; renderResults(); };
  for (const choice of ['inverse', 'normal']) {
    $('mode-' + choice).onclick = () => {
      mode = choice;
      shown = 12;
      selectedId = null;
      $('mode-inverse').setAttribute('aria-pressed', String(mode === 'inverse'));
      $('mode-normal').setAttribute('aria-pressed', String(mode === 'normal'));
      renderResults();
    };
  }
  $('more').onclick = () => { shown += 12; renderResults(); };
  bindSheetDrag();
  $('close-dialog').onclick = () => $('dialog').close();
  $('dialog').addEventListener('close', () => {
    $('dialog').classList.remove('settings-screen');document.querySelector('.settings-back')?.remove();
    if (dialogOpener?.isConnected) dialogOpener.focus({ preventScroll: true });
  });
  systemTheme.addEventListener?.('change', applyTheme);
  document.addEventListener('keydown', event => {
    if (!compact.matches && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f' && !$('dialog').open) {
      event.preventDefault();
      $('search').focus();
    }
  });
  $('about').onclick = showSettings;
}

applyTheme();
populateFilters();
applyLocale();
bindEvents();
initializeGlassSwitches();
renderPantry();
renderResults();

refreshContentLocale();
// Web and unsupported native shells provide a foreground greeting only.
window.addEventListener('fridge-newyear-state',()=>{
 const dialog=$('dialog');
 if(dialog?.open&&dialog.classList.contains('settings-root'))showSettings();
});
setInterval(()=>{
 const greeting=globalThis.FridgeNewYearBridge.foregroundTick(locale);
 if(!greeting)return;
 const notice=element('aside',undefined,'newyear-notice');
 notice.setAttribute('role','status');
 notice.append(element('strong',greeting.title),element('p',greeting.body),button(tr('done'),'primary',()=>notice.remove()));
 document.body.append(notice);
 setTimeout(()=>notice.remove(),60000);
},1000);
