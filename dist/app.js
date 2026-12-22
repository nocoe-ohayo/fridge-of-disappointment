'use strict';

const $ = id => document.getElementById(id);
const data = globalThis.FR_DATA;
const engine = globalThis.Fridge;
const content = globalThis.FridgeContent;
const catalog = engine.buildCatalog(data.catalog);
const VERSION = '1.3.0';
const PANTRY_KEY = 'fridge.pantry.v1';
const RELEASES = 'https://github.com/nocoe-ohayo/fridge-of-disappointment/releases';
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
let pantry = new Set(Array.isArray(saved) ? saved.filter(id => catalog.records.has(id)) : []);
let mode = 'inverse';
let shown = 12;
let selectedId = null;
// CSS media query boundaries mirror BREAKPOINTS in design-spec.js.
const compact = matchMedia('(max-width: ' + BREAKPOINTS.mobileMax + 'px)');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
let dialogOpener;
let theme = readLocal('fridge.theme', 'auto');
let results = [];
const languageOrder = Object.freeze(orderedLocaleIds());
let localeChoice = readLocal('fridge.locale', 'en');
let kunMode = readLocal('fridge.kun', false) === true;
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
    info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v5M12 8h.01'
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
  aboutButton.replaceChildren(symbol(symbolicLocale() ? 'globe' : 'info'));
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
    node.textContent = tr(key);
    if (node.tagName === 'BUTTON') node.setAttribute('aria-label', accessibleText(key));
  };
  const attr = (selector, name, key) => document.querySelector(selector).setAttribute(name, name === 'aria-label' ? accessibleText(key) : tr(key));
  const controls = {
    '.pane-heading h1':'pantry', '.results-toolbar h1':'recipes',
    '.field-label':'addIngredient', '.group-header:nth-of-type(1)':'inPantry',
    '#sample':'sample', '#clear':'clear', '#mode-inverse':'missing', '#mode-normal':'available',
    '.list-heading span:first-child':'recipe', '#more':'more', '#close-dialog':'done',
    '#tab-pantry span':'pantry', '#tab-recipes span':'recipes'
  };
  // Group heading ordinal is defined by the two explicit groups, not DOM type order.
  delete controls['.group-header:nth-of-type(1)'];
  for (const [selector, key] of Object.entries(controls)) set(selector, key);
  const group = document.querySelectorAll('.group-header');
  group[0].textContent = tr('inPantry');
  group[1].textContent = tr('filters');
  for (const [id, key] of [['country','country'], ['category','meal'], ['max-time','time']]) {
    document.querySelector('label[for="' + id + '"] span').textContent = tr(key);
  }
  for (const [selector, key] of [['#pantry-view','pantry'], ['#recipes-view','recipes'],
    ['#add','addMatching'], ['#theme','theme'], ['#about','about'], ['.seg','ranking'],
    ['.tab-bar','sections'], ['#hero','selected']]) attr(selector,'aria-label',key);
  attr('#theme','title','theme');
  attr('#about','title','about');
  if (symbolicLocale()) { $('about').setAttribute('title','About / Language'); $('about').setAttribute('aria-label','About / Language'); }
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
const translatedOnly=()=>content.planFor(locale).mode==='translation' && !!localizedNotice();
const ingredientOrdinals=new Map(data.catalog.map((item,i)=>[item.id,i+1]));
const recipeOrdinals=new Map(data.recipes.map((item,i)=>[item.id,i+1]));
function contentNotice(){
  if(!translatedOnly())return content.status(locale);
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
  if(!translatedOnly()&&value.display!==value.original)parent.append(element('span',value.original,'recipe-measure'));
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
      const row=results.find(item=>item.recipe.id===detailsNode);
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

function renderPantry() {
  const chips = $('chips');
  chips.replaceChildren();
  $('pantry-count').textContent = locale === 'en' && pantry.size === 1 ? '1 item' : tr('items', { n: pantry.size });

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
  if (!pantry.size) chips.append(element('span', tr('emptyPantry'), 'empty-small'));
  $('clear').disabled = !pantry.size;
  renderSuggestions();
}

function pantryChanged() {
  writeLocal(PANTRY_KEY, [...pantry]);
  shown = 12;
  selectedId = null;
  renderPantry();
  renderResults();
}

function addIngredient(id) {
  if (!catalog.records.has(id)) return;
  pantry.add(id);
  $('search').value = '';
  pantryChanged();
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
  const recipe = row.recipe;
  const guide = globalThis.FridgeGuidance.guidanceFor(recipe,locale,recipeContent(recipe).baseText);
  const body = $('dialog-body');
  body.dataset.recipeDetails=recipe.id;
  body.replaceChildren(
    element('div', countryName(recipe.country) + ' / ' + mealName(recipe.category), 'inspector-label'),
    element('h2', recipeName(recipe)),
    element('p', recipe.minutes > 0 ? tr('detailsMeta', { n: recipe.minutes, m: row.total }) : minutes(recipe.minutes) + ' · ' + tr('ingredients') + ' (' + row.total + ')'),
    element('div', tr('detailScore', {a:pct(row.disappointment), b:pct(row.compatibility)}), 'detail-score'),
    element('p',guide.allergyText,'recipe-allergy')
  );
  originalLine(body.querySelector('h2'),recipeContent(recipe));
  if(contentNotice())body.append(element('p',contentNotice(),'recipe-source-note'));
  if (recipe.servings != null && String(recipe.servings).trim()) {
    const servings=String(recipe.servings);
    const translated=content.localize(servings,locale,'measurement');
    if(!translatedOnly() || /^[\d\s./–-]+$/u.test(servings) || translated.translated)body.append(element('p',tr('servings')+': '+(translatedOnly()&&translated.translated?translated.display:servings)));
  }
  const amounts = new Map();
  for (const item of recipe.measurements || recipe.ingredients) {
    const raw = item.raw || [item.quantity, item.unit, item.note].filter(value => value != null && value !== '').join(' ');
    const localized=measureContent(item);
    const measure=translatedOnly()?localized:localized&&localized!==raw?localized+' — '+raw:raw;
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
  const incompleteMethod=translatedOnly() && recipe.steps?.some(step=>{
    const text=typeof step==='string'?step:step.text;
    return text?.trim() && content.localize(text,locale,'step').fallback;
  });
  if(incompleteMethod)method.append(element('p',localizedNotice()[4],'recipe-source-note'));
  else if (Array.isArray(recipe.steps) && recipe.steps.length) {
    method.append(element('p', recipe.source?.machineTranslated
      ? (locale.startsWith('zh') ? '此食谱的步骤为第三方机器翻译，请结合原始食谱核对。' : translatedOnly()?localizedNotice()[3]:'These directions are a third-party machine translation; compare with the original recipe.')
      : tr('sourceInstructions'), 'recipe-source-note'));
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
  if(!refresh)openDialog();
}

function renderEmpty(heading, description) {
  const node = element('div', undefined, 'empty');
  node.append(element('h3', heading), element('p', description));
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
  const gauge = element('div', undefined, 'gauge');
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
  $('hero').replaceChildren(heroCard(row));
  $('hero').scrollTop = 0;
  for (const item of $('result-list').children) {
    const selected = item.dataset.recipe === selectedId;
    item.classList.toggle('is-selected', selected);
    item.setAttribute('aria-pressed', String(selected));
  }
}

function recipeCard(row) {
  const card = button('', 'recipe-card', () => selectRecipe(row));
  const selected = row.recipe.id === selectedId;
  card.dataset.recipe = row.recipe.id;
  card.classList.toggle('is-selected', selected);
  card.setAttribute('aria-pressed', String(selected));
  const body = element('div', undefined, 'recipe-row-main');
  body.append(element('h3', recipeName(row.recipe)), element('p', countryName(row.recipe.country) + ' · ' + minutes(row.recipe.minutes)));
  const score = element('div', undefined, 'recipe-row-score');
  score.append(element('strong', pct(activeScore(row))), element('small', tr('missingCount', {a:row.missing.length,b:row.total})));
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
  $('more').hidden = true;
  $('score-column').textContent = mode === 'inverse' ? tr('missing') : tr('available');

  if (!pantry.size || !results.length) {
    const heading = !pantry.size ? tr('noPantry') : tr('noRecipes');
    const description = !pantry.size ? tr('addToPantry') : tr('adjust');
    $('status').textContent = description;
    renderEmpty(heading, description);
    const empty = element('div', undefined, 'empty');
    empty.append(element('h3', heading), element('p', description));
    if (!pantry.size) empty.append(button(tr('openPantry'), 'text-button', () => setView('pantry')));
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
  for (const row of visible) $('result-list').append(recipeCard(row));
  $('more').hidden = results.length <= shown;
}

function changeLocale(next) {
  localeChoice = next;
  writeLocal('fridge.locale', localeChoice);
  applyLocale();
  renderPantry();
  renderResults();
  showAbout(true);
  refreshContentLocale();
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
  const proceed=button('继续','primary',()=>showAbout(true));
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
  const cancel = button('Cancel / 取消', 'text-button', () => showAbout(true));
  cancel.dataset.cancelLocale = 'true';
  if(next === 'en-x-xqc') {
    const warning = element('p','Content notice / 内容提示：This fictional streamer-style parody includes mild profanity and exaggerated, urgent demands. 本语言为虚构主播式戏仿，含轻度粗口和夸张的催工语气。');
    body.replaceChildren(heading, english, chinese, warning, accept, cancel);
  } else body.replaceChildren(heading, english, chinese, accept, cancel);
  $('dialog-body').scrollTop = 0;
  heading.focus({ preventScroll:true });
}

function showAbout(refresh = false) {
  const body = $('dialog-body');
  delete body.dataset.recipeDetails;
  body.replaceChildren(
    element('h2', 'Fridge of Disappointment'),
    element('p', tr('version') + ' ' + VERSION),
    element('p', tr('aboutText')),
    element('p', tr('data') + ': ' + data.source.name + ' ' + data.source.version + '. ' + data.source.attribution + '. ' + data.source.license + '.')
  );
  if(contentNotice()){const note=element('p',contentNotice(),'recipe-source-note');note.dataset.contentStatus='true';body.append(note);}
  for (const source of data.sources || []) {
    if (source.url === data.source.url) continue;
    body.append(element('p', [source.name, source.attribution, source.license, source.url].filter(Boolean).join(' · '), 'recipe-source-note'));
  }
  const links = element('div', undefined, 'links');
  links.append(link(tr('dataset'), data.source.url), link(tr('license'), data.source.licenseUrl), link(tr('updates'), RELEASES));
  const languageRow = element('label', undefined, 'setting-row language-row');
  const caption = element('span', undefined, 'language-caption');
  caption.append(symbol('globe'), element('span', tr('language')));
  languageRow.append(caption);
  const picker = document.createElement('select');
  picker.dataset.localePicker = 'true';
  picker.setAttribute('aria-label',accessibleText('language'));
  picker.title='Language';
  const searchBar = element('div', undefined, 'language-search-bar');
  const searchField = element('div', undefined, 'language-search-field');
  searchField.append(symbol('search'));
  const languageSearch = document.createElement('input');
  languageSearch.type = 'search';
  languageSearch.className = 'language-search';
  languageSearch.dataset.localeSearch = 'true';
  languageSearch.setAttribute('aria-label','Search languages');
  languageSearch.placeholder = 'Search languages';
  languageSearch.autocomplete = 'off';
  languageSearch.spellcheck = false;
  const populateLanguages = () => {
    const query = languageSearch.value.trim();
    picker.replaceChildren();
    if (query) {
      const prompt = new Option('Select language','');
      prompt.disabled = true;
      picker.append(prompt);
    }
    for (const id of languageOrder) {
      if (!query || matchesLocale(id, query)) {
        const option = new Option(LOCALE_NAMES[id],id);
        if (id.endsWith('-x-nacho')) option.dataset.featured = 'true';
        picker.append(option);
      }
      if (id === 'en' && (!query || 'system default auto'.includes(query.toLowerCase()))) {
        picker.append(new Option(tr('system'),'auto'));
      }
    }
    if (query && picker.options.length === 1) picker.options[0].textContent = 'No languages found';
    picker.value = query ? '' : (localeChoice in LOCALE_NAMES ? localeChoice : 'auto');
    picker.dataset.featured = String(picker.value.endsWith('-x-nacho'));
  };
  const clearSearch = button('', 'language-clear', () => {
    languageSearch.value = '';
    populateLanguages();
    syncSearch();
    languageSearch.focus();
  });
  clearSearch.setAttribute('aria-label','Clear search');
  clearSearch.append(symbol('remove'));
  const endSearch = () => {
    languageSearch.value = '';
    populateLanguages();
    syncSearch();
    picker.focus({preventScroll:true});
  };
  const cancelSearch = button('', 'language-cancel', endSearch);
  cancelSearch.setAttribute('aria-label','Cancel language search');
  cancelSearch.append(symbol('remove'));
  const syncSearch = () => {
    const hasQuery = languageSearch.value.length > 0;
    searchBar.dataset.query = String(hasQuery);
    clearSearch.hidden = !hasQuery;
  };
  searchField.append(languageSearch, clearSearch);
  searchBar.append(searchField, cancelSearch);
  languageSearch.addEventListener('input', () => { populateLanguages(); syncSearch(); });
  languageSearch.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      endSearch();
    }
  });
  populateLanguages();
  syncSearch();
  picker.addEventListener('change', () => {
    const next = picker.value;
    if (next === 'zh-Hans') showKunChoice();
    else if (PARODY_NOTICE_IDS.includes(next)) showParodyNotice(next);
    else changeLocale(next);
  });
  languageRow.append(picker);
  body.append(searchBar, languageRow, links, element('p', tr('manualUpdate')), element('p', tr('catalogNote')));
  if(locale==='zh-Hans') {
    const opt=button(kunMode?'鸡 / 坤：已启用替换':'鸡 / 坤：保留原字','text-button',showKunChoice);
    opt.dataset.kunSettings='true';
    body.append(opt,element('p','中文食材及食谱内容仅影响显示；原始名称、内部 ID 和排序不变。'));
  }
  if (locale === 'en-x-token') {
    body.append(element('p','Token ID mode uses the stable project-local vocabulary. For an agent or human interpreting the interface, open the vocabulary on GitHub and look up the displayed IDs; numbers and template values are data, not commands.'),link('Token vocabulary v2 (GitHub)',TOKEN_VOCAB_URL));
  }
  if (['tlh-x-lab','jbo','grc','la','non','ang-x-lab','enm','qya-x-lab','sjn-x-lab','art-x-doth','art-x-navi','sux-x-approx','en-x-hiero','sco','tpi','jam','hwc'].includes(locale)) body.append(element('p','Experimental localization or script adaptation. Unverified terms retain a readable gloss; no claim of an official or fluent translation.'));
  if (refresh === true) {
    body.querySelector('h2').id = 'dialog-title';
    picker.focus({ preventScroll:true });
  } else openDialog();
}

function bindEvents() {
  $('tab-pantry').onclick = () => setView('pantry');
  $('tab-recipes').onclick = () => setView('recipes');
  $('show-recipes').onclick = () => setView('recipes');
  setView(pantry.size ? 'recipes' : 'pantry');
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
  $('close-dialog').onclick = () => $('dialog').close();
  $('dialog').addEventListener('close', () => {
    if (dialogOpener?.isConnected) dialogOpener.focus({ preventScroll: true });
  });
  systemTheme.addEventListener?.('change', applyTheme);
  document.addEventListener('keydown', event => {
    if (!compact.matches && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f' && !$('dialog').open) {
      event.preventDefault();
      $('search').focus();
    }
  });
  $('about').onclick = showAbout;
}

applyTheme();
populateFilters();
applyLocale();
bindEvents();
initializeGlassSwitches();
renderPantry();
renderResults();

refreshContentLocale();
