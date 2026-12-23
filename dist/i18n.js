'use strict';

/* Interface localization. Recipe and ingredient names remain source data.
   The translation table is validated by tests; all languages use keys in the
   same order, and numeric / name placeholders are validated independently. */
const LOCALE_NAMES = Object.freeze({
  "en": "English",
  "zh-Hans": "简体中文",
  "zh-Hant": "繁體中文",
  "ja": "日本語",
  "ko": "한국어",
  "es": "Español",
  "fr": "Français",
  "de": "Deutsch",
  "pt": "Português",
  "ru": "Русский",
  "ar": "العربية",
  "hi": "हिन्दी",
  "id": "Bahasa Indonesia",
  "it": "Italiano",
  "tr": "Türkçe",
  "vi": "Tiếng Việt",
  "th": "ไทย",
  "zh-Hans-x-ciallo": "Ciallo语（∠・ω< ）⌒★",
  "zh-Hans-x-jiahao": "嘉豪语",
  "zh-Hans-x-chuuni": "中二语",
  "ja-x-chuuni": "厨二病語",
  "zh-Hans-x-memes": "中国梗语",
  "en-x-memes": "Internet Meme English",
  "zh-Hans-x-maid": "女仆语",
  "en-x-maid": "Maid Cafe English",
  "ja-x-maid": "メイド語",
  "zh-Hans-x-nacho": "甘城语言 ♡",
  "en-x-nacho": "Nachoneko-style English ♡",
  "ja-x-nacho": "なちょ猫風（日本語） ♡",
  "tlh-x-lab": "tlhIngan Hol",
  "en-x-upside": "ɥsᴉlƃuƎ uʍop-ǝpᴉsd∩",
  "lzh-x-classic": "文言",
  "eo": "Esperanto",
  "jbo": "la lojban",
  "yue": "粵語",
  "en-x-lolcat": "LOLCAT",
  "en-x-pirate": "Pirate Speak (Th’ Seven Seas)",
  "en-x-bard": "Shakespearean English",
  "ang-x-lab": "Ænglisc",
  "en-x-anglish": "Anglish",
  "en-x-american": "SUPER AMERICA 🇺🇸",
  "zh-Hans-x-sino": "超级中国 🇨🇳",
  "zh-Hans-x-libai": "李白语",
  "en-x-sga": "ᓭℸᔑリ↸ᔑ∷↸ ⊣ᔑꖎᔑᓵℸ╎ᓵ ᔑꖎ!¡⍑ᔑʖᒷℸ",
  "en-x-emoji": "😀🗣️",
  "en-x-morse": "-- --- .-. ... . / -.-. --- -.. .",
  "zh-Hans-x-mars": "吙煋攵",
  "zh-Hans-x-waste": "废话语（就是废话）",
  "en-x-corp": "Corporate Speak",
  "en-x-brainrot": "BRAINROT",
  "en-x-hiero": "𓀀𓀁𓀂",
  "en-x-leet": "13375P34K",
  "en-x-binary": "01000010 01001001 01001110 01000001 01010010 01011001",
  "en-x-ai": "{\"lang\":\"AI\"}",
  "en-x-token": "[63, 4, 29]",
  "grc": "Ἑλληνική",
  "la": "Lingua Latina",
  "non": "Norrœnt mál",
  "sux-x-approx": "𒅴𒂠",
  "qya-x-lab": "Quenya",
  "sjn-x-lab": "Sindarin",
  "art-x-doth": "Dothraki",
  "art-x-navi": "Lìʼfya leNaʼvi",
  "en-x-hex": "48 45 58",
  "en-x-base64": "QmFzZTY0",
  "en-x-zalgo": "Z̴a̷l̷g̴o̶ T̷e̶x̵t̸",
  "en-x-braille": "⠃⠗⠁⠊⠇⠇⠑",
  "zh-Hans-x-service": "客服腔",
  "zh-Hans-x-read": "已读乱回语",
  "zh-Hans-x-click": "营销号震惊体",
  "zxx-x-silent": "🔇",
  "sco": "Scots",
  "tpi": "Tok Pisin",
  "en-x-singlish": "Singlish",
  "jam": "Patwa",
  "hwc": "Hawaiian Pidgin",
  "enm": "Middle English",
  "en-x-late": "Late Modern English",
  "en-x-polari": "Polari",
  "en-x-cockney": "Cockney Rhyming Slang",
  "en-x-aussie": "Australian Slang",
  "tok": "toki pona",
  "en-x-python": "print(\"Python\")",
  "en-x-c": "puts(\"C\");",
  "en-x-sql": "SELECT 'SQL';",
  "ja-x-tsugaru": "津軽弁",
  "ja-x-kansai": "関西弁",
  "ryu-x-lab": "うちなーぐち",
  "wuu-x-wenzhou": "温州话",
  "nan": "閩南語",
  "hak": "客家話",
  "nan-x-teochew": "潮汕話",
  "wuu-x-shanghai": "上海話",
  "zh-Hans-x-sichuan": "四川话",
  "zh-Hans-x-dongbei": "东北话",
  "gsw": "Schwiizerdütsch",
  "bar": "Boarisch",
  "fr-x-quebec": "Français québécois",
  "es-x-lunfardo": "Lunfardo",
  "eu": "Euskara",
  "ga": "Gaeilge",
  "zh-Hans-x-brat": "雌小鬼语",
  "en-x-brat": "Bratty English",
  "ja-x-brat": "メスガキ語",
  "zh-Hans-x-cctv": "央视语",
  "en-x-bbc": "BBC Speak",
  "en-x-cnn": "CNN Speak",
  "zh-Hans-x-novel": "番茄小说语",
  "en-x-rally": "Trump Speak",
  "zh-Hans-x-sportcn": "CCTV 体育解说",
  "en-x-espn": "ESPN Commentary",
  "ja-x-sports": "J SPORTS 実況語",
  "en-x-sky": "Sky Sports Commentary",
  "zh-Hant-x-scoot": "機車語",
  "ja-x-nhk": "NHKニュース語",
  "en-x-xqc": "xQc Speak",
  "zh-Latn-x-pinyin": "Hànyǔ Pīnyīn",
  "ja-x-kana": "ふりがな（ひらがな）",
  "en-GB-x-ipa": "ˈbrɪtɪʃ aɪ piː eɪ",
  "en-US-x-ipa": "əˈmɛrɪkən aɪ piː eɪ"
});

const CHINESE_LANGUAGE_IDS = Object.freeze(["zh-Hans","zh-Hant"]);
const PARODY_NOTICE_IDS = Object.freeze(["en-x-american","zh-Hans-x-sino","zh-Hans-x-cctv","en-x-bbc","en-x-cnn","zh-Hans-x-novel","en-x-rally","zh-Hans-x-sportcn","en-x-espn","ja-x-sports","en-x-sky","ja-x-nhk","en-x-xqc","zh-Hans-x-nacho","en-x-nacho","ja-x-nacho"]);
// Fixed, pre-shuffled release order shared by every installation.
const FACTORY_LOCALE_ORDER = Object.freeze([
  "en", "zh-Hans-x-nacho", "en-x-late", "tlh-x-lab", "en-x-rally", "en-x-token",
  "ja-x-nhk", "zh-Hans-x-novel", "yue", "tok", "ru", "en-x-cockney",
  "en-x-base64", "tr", "zh-Hans-x-waste", "en-x-binary", "ja-x-chuuni", "en-x-hiero",
  "sjn-x-lab", "en-x-c", "en-x-sga", "en-x-ai", "eo", "en-x-emoji",
  "en-x-aussie", "eu", "hak", "zh-Hans-x-ciallo", "zh-Hans-x-dongbei", "grc",
  "en-x-bard", "ja-x-kana", "en-x-hex", "hwc", "zh-Hans-x-maid", "tpi",
  "en-x-python", "nan-x-teochew", "zh-Hans-x-chuuni", "zh-Hans-x-memes", "it", "enm",
  "en-x-morse", "en-x-nacho", "zh-Hans-x-sportcn", "en-x-bbc", "jbo", "ja-x-nacho",
  "lzh-x-classic", "ryu-x-lab", "en-x-xqc", "es-x-lunfardo", "zxx-x-silent", "en-x-polari",
  "en-x-anglish", "en-x-leet", "en-x-pirate", "sux-x-approx", "zh-Hant-x-scoot", "en-x-memes",
  "en-x-brainrot", "en-x-brat", "qya-x-lab", "ko", "ar", "ja-x-sports",
  "nan", "zh-Latn-x-pinyin", "la", "en-x-corp", "en-x-upside", "art-x-doth",
  "en-x-sky", "ja", "art-x-navi", "en-x-cnn", "en-x-braille", "en-x-espn",
  "es", "wuu-x-shanghai", "zh-Hans-x-libai", "non", "en-x-lolcat", "ja-x-maid",
  "gsw", "zh-Hans-x-brat", "en-x-american", "en-x-sql", "de", "sco",
  "fr-x-quebec", "zh-Hans-x-click", "en-x-zalgo", "id", "ga", "zh-Hans-x-cctv",
  "zh-Hans-x-sino", "ja-x-tsugaru", "pt", "zh-Hans-x-mars", "zh-Hans-x-sichuan", "fr",
  "zh-Hans-x-read", "ang-x-lab", "ja-x-kansai", "en-GB-x-ipa", "en-x-maid", "zh-Hans-x-jiahao",
  "vi", "th", "ja-x-brat", "bar", "jam", "hi",
  "en-US-x-ipa", "zh-Hans-x-service", "en-x-singlish", "wuu-x-wenzhou", "zh-Hans", "zh-Hant",
]);
function orderedLocaleIds() {
  return [...FACTORY_LOCALE_ORDER];
}
const LOCALE_SEARCH_ALIASES = Object.freeze({
  'zh-Hans-x-nacho':'Nachoneko Chinese なちょ猫 甘城なつき', 'en-x-nacho':'Nachoneko English なちょ猫', 'ja-x-nacho':'Nachoneko Japanese 甘城なつき',
  'zh-Hans-x-maid':'Maid Cafe Chinese 女仆', 'en-x-maid':'Maid Cafe English', 'ja-x-maid':'Maid Cafe Japanese メイド',
  'zh-Hans-x-memes':'Chinese Internet Memes 中国网络梗', 'en-x-memes':'English Internet Memes 外国梗',
  'zh-Hans-x-chuuni':'Chuunibyou Chinese 中二病', 'ja-x-chuuni':'Chuunibyou Japanese 厨二病',
  'zh-Hans':'Simplified Chinese Mandarin 简体中文', 'zh-Hant':'Traditional Chinese Mandarin 繁體中文',
  'en-x-upside':'Upside-down English 颠倒英语', 'en-x-sga':'Standard Galactic Alphabet Minecraft enchanting table 附魔台语',
  'en-x-emoji':'Emoji', 'en-x-morse':'Morse Code 摩尔斯电码', 'en-x-hiero':'Egyptian Hieroglyphs 古埃及象形文字',
  'en-x-leet':'Leetspeak 1337', 'en-x-binary':'Binary 二进制', 'en-x-ai':'AI JSON', 'en-x-token':'Token ID',
  'sux-x-approx':'Sumerian Cuneiform 苏美尔语', 'en-x-hex':'Hex Hexadecimal', 'en-x-base64':'Base64',
  'en-x-zalgo':'Zalgo Text', 'en-x-braille':'Braille', 'zxx-x-silent':'Silent 完全静默语',
  'en-GB-x-ipa':'British English IPA', 'en-US-x-ipa':'American English IPA',
  'ja-x-kana':'Japanese Furigana Hiragana 日语注音', 'zh-Latn-x-pinyin':'Mandarin Pinyin 拼音',
  'tlh-x-lab':'Klingon 克林贡语', 'jbo':'Lojban 逻辑语', 'eo':'Esperanto 世界语',
  'en-x-python':'Python', 'en-x-c':'C', 'en-x-sql':'SQL', 'qya-x-lab':'Quenya', 'sjn-x-lab':'Sindarin',
  'art-x-doth':'Dothraki', 'art-x-navi':"Na'vi"
});
const normalizedLanguageText = text => String(text).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim();
function matchesLocale(id, query) {
  let englishName = '';
  try { englishName = new Intl.DisplayNames(['en'], {type:'language'}).of(id) || ''; } catch {}
  const haystack = normalizedLanguageText([id, LOCALE_NAMES[id], LOCALE_SEARCH_ALIASES[id] || '', englishName].join(' '));
  return normalizedLanguageText(query).split(/\s+/).every(term=>haystack.includes(term));
}

const LOCALE_KEYS = [
  "pantry recipes addIngredient search addMatching inPantry sample clear filters country meal time all any min hour stored view",
  "recipe missing available matched required none selected ingredients more done theme about ranking sections noMatching add emptyPantry",
  "items remove choose notFound detailScore nutrition seeIngredients noPantry noRecipes addToPantry adjust openPantry results",
  "version aboutText data dataset license updates manualUpdate language system recipeCount countryCount missingCount detailsMeta catalogNote",
  "main soup bread snack salad sauce breakfast dessert side drink",
  "recipeDetails cookingMethod servings recipeSource methodUnavailable sourceInstructions unknownTime"
].map(group => group.split(' '));
const LOCALE_PACKS = {
  "en": [
    "Pantry|Recipes|Add ingredient|Search ingredients|Add matching ingredient|In your pantry|Try sample pantry|Clear all|Filters|Country|Meal type|Time|All|Any|{n} min|{n} hours|Stored on this device|View recipes",
    "Recipe|Missing|Available|Matched|Required|None|Selected recipe|Ingredients|Show more|Done|Switch color theme|About this app|Ranking mode|Application sections|No matching ingredients.|Add|Your pantry is empty.",
    "{n} items|Remove {name}|Choose an ingredient below.|Ingredient not found.|{a} missing · {b} matched|Matches ingredient IDs only. Not an allergy or nutrition check.|See ingredients|No pantry items|No recipes found|Add ingredients to your pantry.|Adjust the recipe filters.|Open pantry|{n} results · {m} with no matching ingredients",
    "Version|Recipes ranked by how many ingredients you do not have. No account, no internet required.|Data|Dataset|Data license|Check for updates|Download a newer release from GitHub to update manually.|Language|System default|{n} recipes|{n} countries|{a}/{b} missing|{n} min · {m} ingredients|Recipe and ingredient names retain their source language.",
    "Main|Soup|Bread|Snack|Salad|Sauce|Breakfast|Dessert|Side|Drink"
  ],
  "zh-Hans": [
    "食材库|食谱|添加食材|搜索食材|添加匹配的食材|已有食材|试用示例食材|清空|筛选|国家或地区|餐食类型|时间|全部|不限|{n} 分钟|{n} 小时|保存在此设备|查看食谱",
    "食谱|缺少|已有|匹配|需要|无|已选食谱|食材|显示更多|完成|切换主题|关于应用|排序方式|应用栏目|没有匹配的食材。|添加|食材库为空。",
    "{n} 项|移除 {name}|请在下方选择食材。|未找到食材。|缺少 {a} · 匹配 {b}|仅按食材 ID 匹配，不用于过敏或营养判断。|查看食材|暂无食材|未找到食谱|请先添加食材。|调整食谱筛选条件。|打开食材库|{n} 个结果 · {m} 个无匹配食材",
    "版本|根据缺少的食材比例对食谱排序，无需账号和网络。|数据|数据集|数据许可|检查更新|从 GitHub 下载新版本以手动更新。|语言|跟随系统|{n} 道食谱|{n} 个国家或地区|缺少 {a}/{b}|{n} 分钟 · {m} 种食材|食谱与食材名称保留数据源原文。",
    "主菜|汤|面包|小吃|沙拉|酱料|早餐|甜点|配菜|饮品"
  ],
  "zh-Hant": [
    "食材庫|食譜|新增食材|搜尋食材|新增符合的食材|已有食材|試用範例食材|清空|篩選|國家或地區|餐點類型|時間|全部|不限|{n} 分鐘|{n} 小時|儲存在此裝置|查看食譜",
    "食譜|缺少|已有|符合|需要|無|所選食譜|食材|顯示更多|完成|切換主題|關於應用程式|排序方式|應用程式區塊|沒有符合的食材。|新增|食材庫是空的。",
    "{n} 項|移除 {name}|請在下方選擇食材。|找不到食材。|缺少 {a} · 符合 {b}|僅依食材 ID 比對，不用於過敏或營養判斷。|查看食材|沒有食材|找不到食譜|請先新增食材。|調整食譜篩選條件。|開啟食材庫|{n} 筆結果 · {m} 筆無符合食材",
    "版本|依缺少的食材比例排序食譜，不需帳號或網路。|資料|資料集|資料授權|檢查更新|從 GitHub 下載新版本以手動更新。|語言|跟隨系統|{n} 道食譜|{n} 個國家或地區|缺少 {a}/{b}|{n} 分鐘 · {m} 種食材|食譜及食材名稱保留資料來源原文。",
    "主菜|湯|麵包|小吃|沙拉|醬料|早餐|甜點|配菜|飲品"
  ],
  "ja": [
    "食材庫|レシピ|食材を追加|食材を検索|一致する食材を追加|手持ちの食材|サンプルを試す|すべて削除|絞り込み|国・地域|料理の種類|時間|すべて|指定なし|{n} 分|{n} 時間|この端末に保存|レシピを見る",
    "レシピ|不足|手持ち|一致|必要|なし|選択中のレシピ|食材|もっと見る|完了|テーマを切り替え|アプリについて|並べ替え|アプリのセクション|一致する食材がありません。|追加|食材庫は空です。",
    "{n} 件|{name} を削除|下から食材を選択してください。|食材が見つかりません。|不足 {a} · 一致 {b}|食材 ID のみで照合します。アレルギーや栄養の確認には使えません。|食材を見る|食材がありません|レシピが見つかりません|食材を追加してください。|絞り込み条件を変更してください。|食材庫を開く|{n} 件 · 一致する食材なし {m} 件",
    "バージョン|不足している食材の割合でレシピを並べ替えます。アカウントや通信は不要です。|データ|データセット|データライセンス|更新を確認|GitHub から新しいバージョンをダウンロードして更新します。|言語|システム設定|{n} 件のレシピ|{n} の国・地域|{a}/{b} 不足|{n} 分 · 食材 {m} 種|レシピと食材の名称はデータ元の言語で表示されます。",
    "主菜|スープ|パン|軽食|サラダ|ソース|朝食|デザート|副菜|飲み物"
  ],
  "ko": [
    "식재료|레시피|재료 추가|재료 검색|일치하는 재료 추가|보유 재료|예시 재료 사용|모두 지우기|필터|국가 또는 지역|요리 유형|시간|전체|제한 없음|{n}분|{n}시간|이 기기에 저장|레시피 보기",
    "레시피|부족|보유|일치|필요|없음|선택한 레시피|재료|더 보기|완료|테마 변경|앱 정보|정렬 방식|앱 섹션|일치하는 재료가 없습니다.|추가|보유 재료가 없습니다.",
    "{n}개|{name} 제거|아래에서 재료를 선택하세요.|재료를 찾을 수 없습니다.|부족 {a} · 일치 {b}|재료 ID만 비교합니다. 알레르기 및 영양 검사가 아닙니다.|재료 보기|재료 없음|레시피 없음|재료를 추가하세요.|필터를 조정하세요.|식재료 열기|결과 {n}개 · 일치 재료 없음 {m}개",
    "버전|부족한 재료의 비율로 레시피를 정렬합니다. 계정이나 인터넷이 필요 없습니다.|데이터|데이터 세트|데이터 라이선스|업데이트 확인|GitHub에서 새 버전을 다운로드해 수동으로 업데이트하세요.|언어|시스템 기본값|레시피 {n}개|{n}개 국가 및 지역|{a}/{b} 부족|{n}분 · 재료 {m}개|레시피 및 재료 이름은 원본 언어로 표시됩니다.",
    "메인 요리|수프|빵|간식|샐러드|소스|아침 식사|디저트|곁들임|음료"
  ],
  "es": [
    "Despensa|Recetas|Añadir ingrediente|Buscar ingredientes|Añadir ingrediente coincidente|En tu despensa|Probar despensa de ejemplo|Borrar todo|Filtros|País o región|Tipo de plato|Tiempo|Todos|Cualquiera|{n} min|{n} h|Guardado en este dispositivo|Ver recetas",
    "Receta|Faltan|Disponibles|Coinciden|Necesarios|Ninguno|Receta seleccionada|Ingredientes|Mostrar más|Listo|Cambiar tema|Acerca de la app|Modo de ordenación|Secciones de la app|No hay ingredientes coincidentes.|Añadir|Tu despensa está vacía.",
    "{n} ingredientes|Quitar {name}|Elige un ingrediente abajo.|Ingrediente no encontrado.|{a} faltan · {b} coinciden|Solo compara identificadores de ingredientes. No comprueba alergias ni nutrición.|Ver ingredientes|Sin ingredientes|No se encontraron recetas|Añade ingredientes a tu despensa.|Ajusta los filtros de recetas.|Abrir despensa|{n} resultados · {m} sin coincidencias",
    "Versión|Recetas ordenadas por la proporción de ingredientes que faltan. No requiere cuenta ni internet.|Datos|Conjunto de datos|Licencia de datos|Buscar actualizaciones|Descarga una versión nueva de GitHub para actualizar manualmente.|Idioma|Predeterminado del sistema|{n} recetas|{n} países o regiones|Faltan {a}/{b}|{n} min · {m} ingredientes|Los nombres de recetas e ingredientes conservan el idioma de origen.",
    "Principal|Sopa|Pan|Tentempié|Ensalada|Salsa|Desayuno|Postre|Guarnición|Bebida"
  ],
  "fr": [
    "Garde-manger|Recettes|Ajouter un ingrédient|Rechercher des ingrédients|Ajouter l’ingrédient correspondant|Vos ingrédients|Essayer un exemple|Tout effacer|Filtres|Pays ou région|Type de plat|Durée|Tous|Indifférent|{n} min|{n} h|Stocké sur cet appareil|Voir les recettes",
    "Recette|Manquants|Disponibles|Correspondants|Requis|Aucun|Recette sélectionnée|Ingrédients|Afficher plus|Terminé|Changer de thème|À propos|Mode de classement|Sections de l’application|Aucun ingrédient correspondant.|Ajouter|Votre garde-manger est vide.",
    "{n} ingrédients|Retirer {name}|Choisissez un ingrédient ci-dessous.|Ingrédient introuvable.|{a} manquants · {b} correspondants|Seuls les identifiants sont comparés. Aucun contrôle allergique ou nutritionnel.|Voir les ingrédients|Aucun ingrédient|Aucune recette trouvée|Ajoutez des ingrédients.|Modifiez les filtres de recettes.|Ouvrir le garde-manger|{n} résultats · {m} sans correspondance",
    "Version|Les recettes sont classées selon la proportion d’ingrédients manquants. Aucun compte ni Internet requis.|Données|Jeu de données|Licence des données|Rechercher des mises à jour|Téléchargez une nouvelle version sur GitHub pour effectuer la mise à jour manuellement.|Langue|Par défaut du système|{n} recettes|{n} pays ou régions|{a}/{b} manquants|{n} min · {m} ingrédients|Les noms des recettes et des ingrédients restent dans la langue source.",
    "Plat principal|Soupe|Pain|En-cas|Salade|Sauce|Petit-déjeuner|Dessert|Accompagnement|Boisson"
  ],
  "de": [
    "Vorrat|Rezepte|Zutat hinzufügen|Zutaten suchen|Passende Zutat hinzufügen|Dein Vorrat|Beispielvorrat testen|Alles löschen|Filter|Land oder Region|Gerichtstyp|Zeit|Alle|Beliebig|{n} Min.|{n} Std.|Auf diesem Gerät gespeichert|Rezepte anzeigen",
    "Rezept|Fehlend|Vorhanden|Übereinstimmung|Benötigt|Keine|Ausgewähltes Rezept|Zutaten|Mehr anzeigen|Fertig|Farbschema wechseln|Über diese App|Sortierung|App-Bereiche|Keine passenden Zutaten.|Hinzufügen|Dein Vorrat ist leer.",
    "{n} Zutaten|{name} entfernen|Wähle unten eine Zutat.|Zutat nicht gefunden.|{a} fehlend · {b} passend|Nur Zutaten-IDs werden verglichen. Keine Allergie- oder Nährwertprüfung.|Zutaten ansehen|Keine Zutaten|Keine Rezepte gefunden|Füge Zutaten zum Vorrat hinzu.|Passe die Rezeptfilter an.|Vorrat öffnen|{n} Ergebnisse · {m} ohne Übereinstimmung",
    "Version|Rezepte werden nach dem Anteil fehlender Zutaten sortiert. Kein Konto und kein Internet nötig.|Daten|Datensatz|Datenlizenz|Nach Updates suchen|Lade eine neuere Version von GitHub für ein manuelles Update herunter.|Sprache|Systemstandard|{n} Rezepte|{n} Länder oder Regionen|{a}/{b} fehlen|{n} Min. · {m} Zutaten|Rezept- und Zutatennamen bleiben in der Originalsprache.",
    "Hauptgericht|Suppe|Brot|Snack|Salat|Soße|Frühstück|Dessert|Beilage|Getränk"
  ],
  "pt": [
    "Despensa|Receitas|Adicionar ingrediente|Buscar ingredientes|Adicionar ingrediente correspondente|Na sua despensa|Testar despensa de exemplo|Limpar tudo|Filtros|País ou região|Tipo de prato|Tempo|Todos|Qualquer|{n} min|{n} h|Salvo neste dispositivo|Ver receitas",
    "Receita|Faltantes|Disponíveis|Correspondentes|Necessários|Nenhum|Receita selecionada|Ingredientes|Mostrar mais|Concluído|Alternar tema|Sobre o app|Modo de classificação|Seções do app|Nenhum ingrediente correspondente.|Adicionar|Sua despensa está vazia.",
    "{n} ingredientes|Remover {name}|Escolha um ingrediente abaixo.|Ingrediente não encontrado.|{a} faltantes · {b} correspondentes|Compara apenas IDs de ingredientes. Não verifica alergias ou nutrição.|Ver ingredientes|Sem ingredientes|Nenhuma receita encontrada|Adicione ingredientes à despensa.|Ajuste os filtros das receitas.|Abrir despensa|{n} resultados · {m} sem correspondência",
    "Versão|Receitas ordenadas pela proporção de ingredientes faltantes. Não precisa de conta nem internet.|Dados|Conjunto de dados|Licença dos dados|Verificar atualizações|Baixe uma nova versão do GitHub para atualizar manualmente.|Idioma|Padrão do sistema|{n} receitas|{n} países ou regiões|{a}/{b} faltantes|{n} min · {m} ingredientes|Os nomes das receitas e ingredientes mantêm o idioma original.",
    "Prato principal|Sopa|Pão|Lanche|Salada|Molho|Café da manhã|Sobremesa|Acompanhamento|Bebida"
  ],
  "ru": [
    "Запасы|Рецепты|Добавить ингредиент|Поиск ингредиентов|Добавить подходящий ингредиент|Ваши запасы|Попробовать пример|Очистить всё|Фильтры|Страна или регион|Тип блюда|Время|Все|Любое|{n} мин|{n} ч|Хранится на устройстве|Посмотреть рецепты",
    "Рецепт|Не хватает|В наличии|Совпадает|Необходимо|Нет|Выбранный рецепт|Ингредиенты|Показать ещё|Готово|Сменить тему|О приложении|Режим сортировки|Разделы приложения|Подходящих ингредиентов нет.|Добавить|Ваши запасы пусты.",
    "{n} ингредиентов|Удалить {name}|Выберите ингредиент ниже.|Ингредиент не найден.|Не хватает {a} · совпадает {b}|Сравниваются только ID ингредиентов. Это не проверка аллергий или питания.|Посмотреть ингредиенты|Нет ингредиентов|Рецепты не найдены|Добавьте ингредиенты в запасы.|Измените фильтры рецептов.|Открыть запасы|Результатов: {n} · без совпадений: {m}",
    "Версия|Рецепты сортируются по доле недостающих ингредиентов. Аккаунт и интернет не нужны.|Данные|Набор данных|Лицензия данных|Проверить обновления|Скачайте новую версию с GitHub для ручного обновления.|Язык|Системный язык|Рецептов: {n}|Стран и регионов: {n}|Не хватает {a}/{b}|{n} мин · ингредиентов: {m}|Названия рецептов и ингредиентов остаются на языке источника.",
    "Основное блюдо|Суп|Хлеб|Закуска|Салат|Соус|Завтрак|Десерт|Гарнир|Напиток"
  ],
  "ar": [
    "المخزون|الوصفات|إضافة مكوّن|البحث عن المكوّنات|إضافة المكوّن المطابق|المكوّنات المتوفرة|تجربة مخزون نموذجي|مسح الكل|عوامل التصفية|البلد أو المنطقة|نوع الطبق|الوقت|الكل|أي وقت|{n} دقيقة|{n} ساعة|محفوظ على هذا الجهاز|عرض الوصفات",
    "وصفة|ناقص|متوفر|مطابق|مطلوب|لا شيء|الوصفة المحددة|المكوّنات|عرض المزيد|تم|تغيير المظهر|حول التطبيق|طريقة الترتيب|أقسام التطبيق|لا توجد مكوّنات مطابقة.|إضافة|المخزون فارغ.",
    "{n} مكوّنات|إزالة {name}|اختر مكوّناً أدناه.|لم يتم العثور على المكوّن.|{a} ناقص · {b} مطابق|تتم المطابقة حسب معرّفات المكوّنات فقط، ولا يتم التحقق من الحساسية أو التغذية.|عرض المكوّنات|لا توجد مكوّنات|لم يتم العثور على وصفات|أضف مكوّنات إلى مخزونك.|عدّل عوامل تصفية الوصفات.|فتح المخزون|{n} نتيجة · {m} دون مكوّنات مطابقة",
    "الإصدار|تُرتّب الوصفات وفق نسبة المكوّنات الناقصة. لا يلزم حساب أو اتصال بالإنترنت.|البيانات|مجموعة البيانات|ترخيص البيانات|التحقق من التحديثات|نزّل إصداراً أحدث من GitHub للتحديث يدوياً.|اللغة|لغة النظام|{n} وصفة|{n} بلد ومنطقة|ناقص {a}/{b}|{n} دقيقة · {m} مكوّنات|تبقى أسماء الوصفات والمكوّنات بلغة المصدر.",
    "طبق رئيسي|حساء|خبز|وجبة خفيفة|سلطة|صلصة|فطور|حلوى|طبق جانبي|مشروب"
  ],
  "hi": [
    "सामग्री|व्यंजन|सामग्री जोड़ें|सामग्री खोजें|मिलती हुई सामग्री जोड़ें|आपकी सामग्री|नमूना आज़माएँ|सब हटाएँ|फ़िल्टर|देश या क्षेत्र|व्यंजन का प्रकार|समय|सभी|कोई भी|{n} मिनट|{n} घंटे|इस डिवाइस पर सहेजा गया|व्यंजन देखें",
    "व्यंजन|कम|उपलब्ध|मेल|आवश्यक|कोई नहीं|चुना गया व्यंजन|सामग्री|और दिखाएँ|हो गया|थीम बदलें|ऐप के बारे में|क्रम का तरीका|ऐप के अनुभाग|मिलती हुई सामग्री नहीं मिली।|जोड़ें|आपकी सामग्री सूची खाली है।",
    "{n} सामग्री|{name} हटाएँ|नीचे से सामग्री चुनें।|सामग्री नहीं मिली।|{a} कम · {b} मेल|केवल सामग्री आईडी मिलाई जाती हैं। एलर्जी या पोषण की जाँच नहीं।|सामग्री देखें|कोई सामग्री नहीं|व्यंजन नहीं मिले|अपनी सूची में सामग्री जोड़ें।|व्यंजन फ़िल्टर बदलें।|सामग्री खोलें|{n} परिणाम · {m} में सामग्री का मेल नहीं",
    "संस्करण|व्यंजन कम पड़ने वाली सामग्री के अनुपात से क्रमबद्ध हैं। खाते या इंटरनेट की आवश्यकता नहीं।|डेटा|डेटासेट|डेटा लाइसेंस|अपडेट देखें|मैन्युअल अपडेट के लिए GitHub से नया संस्करण डाउनलोड करें।|भाषा|सिस्टम की भाषा|{n} व्यंजन|{n} देश या क्षेत्र|{a}/{b} कम|{n} मिनट · {m} सामग्री|व्यंजनों और सामग्री के नाम स्रोत की भाषा में हैं।",
    "मुख्य व्यंजन|सूप|ब्रेड|नाश्ता|सलाद|सॉस|सुबह का नाश्ता|मिठाई|सहायक व्यंजन|पेय"
  ],
  "id": [
    "Persediaan|Resep|Tambah bahan|Cari bahan|Tambah bahan yang cocok|Bahan yang tersedia|Coba contoh persediaan|Hapus semua|Filter|Negara atau wilayah|Jenis hidangan|Waktu|Semua|Bebas|{n} mnt|{n} jam|Disimpan di perangkat ini|Lihat resep",
    "Resep|Kurang|Tersedia|Cocok|Diperlukan|Tidak ada|Resep terpilih|Bahan|Tampilkan lainnya|Selesai|Ganti tema|Tentang aplikasi|Mode pengurutan|Bagian aplikasi|Tidak ada bahan yang cocok.|Tambah|Persediaan kosong.",
    "{n} bahan|Hapus {name}|Pilih bahan di bawah.|Bahan tidak ditemukan.|{a} kurang · {b} cocok|Hanya mencocokkan ID bahan. Bukan pemeriksaan alergi atau gizi.|Lihat bahan|Tidak ada bahan|Resep tidak ditemukan|Tambahkan bahan ke persediaan.|Sesuaikan filter resep.|Buka persediaan|{n} hasil · {m} tanpa bahan cocok",
    "Versi|Resep diurutkan menurut proporsi bahan yang kurang. Tidak perlu akun atau internet.|Data|Set data|Lisensi data|Periksa pembaruan|Unduh versi baru dari GitHub untuk memperbarui secara manual.|Bahasa|Bawaan sistem|{n} resep|{n} negara atau wilayah|{a}/{b} kurang|{n} mnt · {m} bahan|Nama resep dan bahan tetap dalam bahasa sumber.",
    "Hidangan utama|Sup|Roti|Camilan|Salad|Saus|Sarapan|Hidangan penutup|Lauk|Minuman"
  ],
  "it": [
    "Dispensa|Ricette|Aggiungi ingrediente|Cerca ingredienti|Aggiungi ingrediente corrispondente|Nella tua dispensa|Prova una dispensa di esempio|Cancella tutto|Filtri|Paese o regione|Tipo di piatto|Tempo|Tutti|Qualsiasi|{n} min|{n} h|Salvato su questo dispositivo|Vedi ricette",
    "Ricetta|Mancanti|Disponibili|Corrispondenti|Necessari|Nessuno|Ricetta selezionata|Ingredienti|Mostra altro|Fine|Cambia tema|Informazioni sull’app|Modalità di ordinamento|Sezioni dell’app|Nessun ingrediente corrispondente.|Aggiungi|La tua dispensa è vuota.",
    "{n} ingredienti|Rimuovi {name}|Scegli un ingrediente qui sotto.|Ingrediente non trovato.|{a} mancanti · {b} corrispondenti|Confronta solo gli ID degli ingredienti. Non verifica allergie o nutrizione.|Vedi ingredienti|Nessun ingrediente|Nessuna ricetta trovata|Aggiungi ingredienti alla dispensa.|Modifica i filtri delle ricette.|Apri dispensa|{n} risultati · {m} senza corrispondenze",
    "Versione|Ricette ordinate in base alla proporzione degli ingredienti mancanti. Nessun account o Internet necessario.|Dati|Set di dati|Licenza dei dati|Controlla aggiornamenti|Scarica una nuova versione da GitHub per aggiornare manualmente.|Lingua|Predefinita di sistema|{n} ricette|{n} paesi o regioni|{a}/{b} mancanti|{n} min · {m} ingredienti|I nomi di ricette e ingredienti mantengono la lingua originale.",
    "Piatto principale|Zuppa|Pane|Spuntino|Insalata|Salsa|Colazione|Dolce|Contorno|Bevanda"
  ],
  "tr": [
    "Malzemeler|Tarifler|Malzeme ekle|Malzeme ara|Eşleşen malzemeyi ekle|Elindeki malzemeler|Örnek malzemeleri dene|Tümünü temizle|Filtreler|Ülke veya bölge|Yemek türü|Süre|Tümü|Fark etmez|{n} dk|{n} sa|Bu cihazda saklanır|Tarifleri göster",
    "Tarif|Eksik|Mevcut|Eşleşen|Gerekli|Yok|Seçili tarif|Malzemeler|Daha fazla göster|Bitti|Temayı değiştir|Uygulama hakkında|Sıralama modu|Uygulama bölümleri|Eşleşen malzeme yok.|Ekle|Malzeme listen boş.",
    "{n} malzeme|{name} kaldır|Aşağıdan bir malzeme seç.|Malzeme bulunamadı.|{a} eksik · {b} eşleşen|Yalnızca malzeme kimlikleri karşılaştırılır. Alerji veya beslenme kontrolü değildir.|Malzemeleri göster|Malzeme yok|Tarif bulunamadı|Listene malzeme ekle.|Tarif filtrelerini değiştir.|Malzeme listesini aç|{n} sonuç · {m} eşleşme yok",
    "Sürüm|Tarifler eksik malzemelerin oranına göre sıralanır. Hesap veya internet gerekmez.|Veri|Veri kümesi|Veri lisansı|Güncellemeleri kontrol et|Elle güncellemek için GitHub’dan yeni sürümü indir.|Dil|Sistem varsayılanı|{n} tarif|{n} ülke veya bölge|{a}/{b} eksik|{n} dk · {m} malzeme|Tarif ve malzeme adları kaynak dilde kalır.",
    "Ana yemek|Çorba|Ekmek|Atıştırmalık|Salata|Sos|Kahvaltı|Tatlı|Yan yemek|İçecek"
  ],
  "vi": [
    "Nguyên liệu|Công thức|Thêm nguyên liệu|Tìm nguyên liệu|Thêm nguyên liệu phù hợp|Nguyên liệu hiện có|Thử danh sách mẫu|Xóa tất cả|Bộ lọc|Quốc gia hoặc khu vực|Loại món|Thời gian|Tất cả|Bất kỳ|{n} phút|{n} giờ|Lưu trên thiết bị này|Xem công thức",
    "Công thức|Thiếu|Có sẵn|Khớp|Cần|Không có|Công thức đã chọn|Nguyên liệu|Xem thêm|Xong|Đổi giao diện|Giới thiệu ứng dụng|Cách xếp hạng|Các mục ứng dụng|Không có nguyên liệu phù hợp.|Thêm|Danh sách nguyên liệu trống.",
    "{n} nguyên liệu|Xóa {name}|Chọn nguyên liệu bên dưới.|Không tìm thấy nguyên liệu.|Thiếu {a} · khớp {b}|Chỉ đối chiếu ID nguyên liệu. Không kiểm tra dị ứng hoặc dinh dưỡng.|Xem nguyên liệu|Chưa có nguyên liệu|Không tìm thấy công thức|Thêm nguyên liệu vào danh sách.|Điều chỉnh bộ lọc công thức.|Mở danh sách nguyên liệu|{n} kết quả · {m} không có nguyên liệu khớp",
    "Phiên bản|Công thức được xếp theo tỷ lệ nguyên liệu còn thiếu. Không cần tài khoản hoặc Internet.|Dữ liệu|Tập dữ liệu|Giấy phép dữ liệu|Kiểm tra cập nhật|Tải phiên bản mới từ GitHub để cập nhật thủ công.|Ngôn ngữ|Mặc định hệ thống|{n} công thức|{n} quốc gia hoặc khu vực|Thiếu {a}/{b}|{n} phút · {m} nguyên liệu|Tên công thức và nguyên liệu giữ nguyên ngôn ngữ nguồn.",
    "Món chính|Súp|Bánh mì|Món ăn nhẹ|Salad|Nước sốt|Bữa sáng|Món tráng miệng|Món ăn kèm|Đồ uống"
  ],
  "th": [
    "วัตถุดิบ|สูตรอาหาร|เพิ่มวัตถุดิบ|ค้นหาวัตถุดิบ|เพิ่มวัตถุดิบที่ตรงกัน|วัตถุดิบที่มี|ลองรายการตัวอย่าง|ล้างทั้งหมด|ตัวกรอง|ประเทศหรือภูมิภาค|ประเภทอาหาร|เวลา|ทั้งหมด|ไม่จำกัด|{n} นาที|{n} ชั่วโมง|บันทึกบนอุปกรณ์นี้|ดูสูตรอาหาร",
    "สูตรอาหาร|ขาด|มีอยู่|ตรงกัน|ต้องใช้|ไม่มี|สูตรอาหารที่เลือก|วัตถุดิบ|แสดงเพิ่มเติม|เสร็จสิ้น|เปลี่ยนธีม|เกี่ยวกับแอป|วิธีจัดอันดับ|ส่วนของแอป|ไม่พบวัตถุดิบที่ตรงกัน|เพิ่ม|ไม่มีวัตถุดิบในรายการ",
    "{n} รายการ|นำ {name} ออก|เลือกวัตถุดิบด้านล่าง|ไม่พบวัตถุดิบ|ขาด {a} · ตรงกัน {b}|เปรียบเทียบเฉพาะรหัสวัตถุดิบ ไม่ใช่การตรวจสอบอาการแพ้หรือโภชนาการ|ดูวัตถุดิบ|ไม่มีวัตถุดิบ|ไม่พบสูตรอาหาร|เพิ่มวัตถุดิบลงในรายการ|ปรับตัวกรองสูตรอาหาร|เปิดรายการวัตถุดิบ|{n} ผลลัพธ์ · {m} ไม่มีวัตถุดิบที่ตรงกัน",
    "เวอร์ชัน|จัดอันดับสูตรอาหารตามสัดส่วนวัตถุดิบที่ขาด ไม่ต้องมีบัญชีหรืออินเทอร์เน็ต|ข้อมูล|ชุดข้อมูล|ใบอนุญาตข้อมูล|ตรวจสอบการอัปเดต|ดาวน์โหลดเวอร์ชันใหม่จาก GitHub เพื่ออัปเดตด้วยตนเอง|ภาษา|ตามระบบ|{n} สูตรอาหาร|{n} ประเทศหรือภูมิภาค|ขาด {a}/{b}|{n} นาที · {m} วัตถุดิบ|ชื่อสูตรและวัตถุดิบคงไว้ตามภาษาต้นฉบับ",
    "อาหารจานหลัก|ซุป|ขนมปัง|ของว่าง|สลัด|ซอส|อาหารเช้า|ของหวาน|เครื่องเคียง|เครื่องดื่ม"
  ],
  "zh-Hans-x-ciallo": [
    "瓦达西の冰箱|料理图鉴|补给材料喵|搜索食材desu|捕捉匹配食材|已有の材料|试试新手礼包★|全部清空|筛选魔法|国度|料理属性|耗时|全部哟|随便喵|{n} 分钟|{n} 小时|已保存在这台设备哟|探索料理",
    "料理|缺少喵|拥有啦|匹配啦|所需材料|没有呢|选中の料理|材料|再多一点★|完成啦|切换主题魔法|关于瓦达西|料理排序|功能传送门|诶多，没有符合的材料喵。|收下啦|冰箱空空如也desu。",
    "{n} 份材料喵|放走 {name}|诶多，请从下面选择材料哟。|找不到这个材料喵。|缺少 {a} · 匹配 {b}|仅根据材料 ID 施放匹配魔法，不检查过敏或营养哟。|查看材料图鉴|没有材料了喵|没有找到料理|先向冰箱补充材料吧！|调整筛选魔法试试。|打开冰箱★|{n} 份料理 · {m} 份完全没有匹配喵",
    "版本|Ciallo~（∠・ω< ）⌒★ 这里是瓦达西の冰箱！根据缺少的材料排列料理，无需账号或网络desu。愿米娜桑天★天★开★心★喵！|数据结界|材料数据集|数据许可|检查更新魔法|诶多，从 GitHub 下载新版本就能手动更新哟。|语言魔法|跟随系统|{n} 份料理|{n} 个国度|缺少 {a}/{b}|{n} 分钟 · {m} 种材料|料理和材料名称保留原始数据的语言哟。",
    "主料理|汤汤|面包|小点心|沙拉|酱汁|早餐|甜品★|配菜|饮料"
  ],
  "zh-Hans-x-nacho": [
    "冰箱～|今天的料理|加点食材吧|找找那个食材|找到了就加进去|有的食材|试试这个|都清掉吧|筛选一下|哪里来的|什么料理|要多久|都看看|都行呀|{n} 分钟|{n} 小时|存好啦|来看看料理吧",
    "料理|还缺的|有啦|对上了|要准备的食材|没有哦|这个料理|食材|再看看|好啦～|切个主题|关于这个|料理排序|去哪里|嗯？好像没找到呢。|加进去吧|嗯……冰箱空空的，怎么办呀。",
    "{n} 种食材|把 {name} 拿出来|从下面选一个吧。|那个好像找不到诶。|还缺 {a} · 有 {b}|只按食材 ID 算哦，不检查过敏和营养。|看看材料|还什么都没有|没有这样的料理呢|先加点食材吧～|筛选条件换一下试试？|回冰箱啦|{n} 道料理 · {m} 道完全没匹配到",
    "版本|嗯～这是个按缺少食材比例排列菜谱的冰箱。不需要账号，也不用联网哦。|数据|数据集|数据许可|看看有没有更新|从 GitHub 下载新版本手动更新就好了。|语言|跟随系统|{n} 道料理|{n} 个国家或地区|还缺 {a}/{b}|{n} 分钟 · {m} 种食材|料理和食材名还是原数据的语言哦。",
    "主料理|汤|面包|零食|沙拉|酱料|早饭|甜品|配菜|喝的"
],
  "en-x-nacho": [
    "Pantry~|Today's little menu|Let's add ingredients|Find an ingredient|Add that matching one|What we've got|Try this one|Clear it all|Filter a bit|Where from?|Kind of dish|How long?|All of them|Anything's fine~|{n} min|{n} hr|Saved here~|Let's look at recipes",
    "Dish|Still missing|We've got it|Matches|What we need|Nothing~|This dish|Ingredients|More, maybe?|Okay~|Change the theme|About this|Recipe order|Navigation|Hmm? Can't find a matching ingredient.|Add it~|Mmm... the fridge is empty. What now?",
    "{n} ingredients|Remove {name}|Pick one down here.|Huh, couldn't find that one.|Missing {a} · matched {b}|Ingredient IDs only, okay? Allergies and nutrition aren't checked.|Let's see the ingredients|Nothing in the pantry yet|No recipes like that~|Add some ingredients first, okay?|Maybe try changing the filters?|Back to the pantry~|{n} recipes · {m} with no matching ingredients",
    "Version|Mmm~ this fridge sorts recipes by how much you're missing. No account or internet needed.|Data|Dataset|Data license|Anything new?|Download a new release from GitHub and update it manually.|Language|System default|{n} recipes|{n} countries|{a}/{b} missing|{n} min · {m} ingredients|Dish and ingredient names stay in their source language, okay?",
    "Main|Soup|Bread|Snack|Salad|Sauce|Breakfast|Dessert|Side|Drink"
],
  "ja-x-nacho": [
    "冷蔵庫〜|今日のお料理|食材入れよ〜|食材さがそ|合う食材を入れる|持ってる食材|これ試してみる|ぜんぶ消す|ちょっと絞る|どこの国？|料理の種類|どのくらい？|ぜんぶ|なんでも〜|{n} 分|{n} 時間|この端末に保存したよ〜|レシピ見よ",
    "お料理|足りないやつ|あるやつ|一致|必要な食材|ないよ〜|この料理|食材|もっと見る|おっけ〜|テーマ変える|これについて|レシピの順番|移動する|ん？ 合う食材ないみたい。|入れよ〜|ん〜……冷蔵庫、からっぽだね。",
    "{n} 種の食材|{name} を抜く|下からひとつ選んでね〜。|あれ、その食材ないみたい。|不足 {a} · 一致 {b}|食材 ID だけで比べてるよ。栄養やアレルギーは判定しないよ。|食材みてみよ|まだ食材ないね|そういう料理ないみたい|先に食材を入れよっか。|絞り込み変えてみる？|冷蔵庫に戻ろ〜|{n} 件の料理 · 一致なし {m} 件",
    "バージョン|ん〜、この冷蔵庫は足りない食材の割合でレシピを並べるよ。アカウントも通信もいらないの。|データ|データセット|データライセンス|更新あるかな？|GitHub から新しい版をダウンロードして手動で更新してね。|言語|システムに合わせる|{n} 件のレシピ|{n} の国|不足 {a}/{b}|{n} 分 · {m} 種の食材|料理と食材の名前は元データの言語のままだよ〜。",
    "メイン|スープ|パン|おやつ|サラダ|ソース|朝ごはん|デザート|副菜|飲み物"
],
  "zh-Hans-x-maid": [
    "主人の食材库|料理菜单|添置食材|请寻找食材|添加匹配食材|现有食材|准备示例食材|清理食材库|筛选菜单|国家与地区|料理类别|准备时间|全部|随意|{n} 分钟|{n} 小时|已经在本机保存好啦|请查看菜单",
    "料理|缺少的食材|已有食材|匹配度|需要准备的食材|没有呢|主人选中的料理|食材|还想看更多吗|完成啦|切换主题|关于本店|菜单排序|导航|抱歉，没找到匹配的食材呢。|添加好啦|欢迎回来，主人♪ 冰箱里还没有食材呢。",
    "{n} 种食材|移除 {name}|请从下方选择您喜欢的食材。|抱歉，没有找到这种食材。|缺少 {a} · 匹配 {b}|本店仅按食材 ID 匹配，不评估过敏或营养哦。|请查看食材单|食材都还没准备好呢|暂时没有符合条件的料理|请先准备一些食材吧。|请试试调整筛选条件。|回到食材库|{n} 道料理 · {m} 道完全未匹配",
    "版本|欢迎光临♪ 本店按照缺少食材的比例排列料理，不需账号，也无需联网。|数据|数据集|数据许可|检查更新|请从 GitHub 下载新版并手动更新。|语言|跟随系统|{n} 道料理|{n} 个国家或地区|缺少 {a}/{b}|{n} 分钟 · {m} 种食材|料理和食材名称仍保留原始数据语言。",
    "主餐|汤品|面包|小点心|沙拉|酱汁|早餐|甜点|配菜|饮品"
],
  "en-x-maid": [
    "Your pantry, dear guest|Café menu|Add an ingredient|Find an ingredient|Add the matching ingredient|Ingredients on hand|Prepare a sample pantry|Clear the pantry|Menu filters|Country|Dish type|Preparation time|Everything|As you wish|{n} min|{n} hr|Saved on this device, of course|Please view the menu",
    "Dish|Ingredients missing|Available|Matching|Required ingredients|None|Your chosen dish|Ingredients|More dishes, perhaps?|All done ♡|Change the theme|About our café|Menu order|Navigation|My apologies, no matching ingredient.|Add, please|Welcome back, dear guest! Your pantry is empty.",
    "{n} ingredients|Remove {name}|Please choose an ingredient below.|I'm afraid we couldn't find that ingredient.|Missing {a} · matched {b}|We compare ingredient IDs only, not allergens or nutrition.|View the ingredient list|No ingredients prepared yet|No matching dishes at present|Please add some ingredients first.|May I suggest adjusting the filters?|Return to the pantry|{n} dishes · {m} with no matches",
    "Version|Welcome to our little café! Recipes are ranked by the share of ingredients missing. No account or connection is required.|Data|Dataset|Data license|Check for an update|Please download a newer GitHub release and update manually.|Language|System default|{n} dishes|{n} countries|{a}/{b} missing|{n} min · {m} ingredients|Original dish and ingredient names retain their source language.",
    "Main dish|Soup|Bread|Snack|Salad|Sauce|Breakfast|Dessert|Side dish|Drink"
],
  "ja-x-maid": [
    "ご主人様の食材庫|お料理メニュー|食材を追加いたします|食材をお探しください|一致する食材を追加|お手元の食材|お試し食材をご用意|食材庫をお片付け|メニューの絞り込み|国・地域|お料理の種類|ご用意のお時間|すべて|おまかせ|{n} 分|{n} 時間|この端末に保存いたしました|メニューをご覧ください",
    "お料理|不足の食材|お手元にございます|一致率|必要な食材|ございません|お選びのお料理|食材|もっとご覧になりますか？|かしこまりました|テーマを変更|当店について|メニューの順番|ご案内|申し訳ございません。一致する食材がありません。|追加いたします|お帰りなさいませ、ご主人様♪ 食材庫はまだ空でございます。",
    "{n} 種の食材|{name} を取り除きます|下からお好きな食材をお選びください。|申し訳ございません。その食材は見つかりませんでした。|不足 {a} · 一致 {b}|食材 ID のみを照合し、栄養やアレルギーは判定いたしません。|食材一覧をご覧ください|まだ食材がございません|該当のお料理がございません|まず食材をご用意くださいませ。|絞り込み条件を変更してみてくださいませ。|食材庫へ戻る|{n} 件のお料理 · 一致なし {m} 件",
    "バージョン|ようこそ♪ 当店では不足食材の割合でお料理を並べております。アカウントも通信も不要でございます。|データ|データセット|データライセンス|更新を確認|GitHub から新版をダウンロードして、手動で更新してくださいませ。|言語|システムに従う|{n} 件のお料理|{n} の国|不足 {a}/{b}|{n} 分 · {m} 種の食材|お料理と食材の名称は元データの言語を保ちます。",
    "メイン料理|スープ|パン|軽食|サラダ|ソース|朝食|デザート|副菜|お飲み物"
],
  "zh-Hans-x-memes": [
    "冰箱这块|逆天菜谱|加点料|搜一搜家人们|对上了就加|咱就是说现有食材|一键来点狠活|全部重开|条件这块|哪国的|什么类型|多久啊|全部拿下|随便整|{n} 分钟|{n} 小时|本地存着呢|来点菜谱",
    "菜谱|寄了的食材|手里有的|对上了|需要的食材|无|就它了|食材|还有狠活|搞定|换个皮肤|这啥玩意|排序这块|传送门|不是哥们，这食材都没有？|安排|绷不住了，冰箱空的。",
    "{n} 种食材|拿走 {name}|下面挑一个就完事了。|查无此料，寄！|缺 {a} · 有 {b}|匹配只认食材 ID，过敏营养这块不瞎说。|食材给我看看|啥也没有|没菜谱，绷住|先整点食材再说。|条件改改，别硬来。|回冰箱|{n} 道菜 · {m} 道完全不沾边",
    "版本号|逆天菜谱推荐：越缺食材越往前排。没有账号也不用联网，主打一个 666。|数据这块|数据集|数据许可|看看有没有更新|GitHub 下载新版，手动更一下就行。|语言这块|跟系统走|{n} 道菜|{n} 个国家或地区|缺 {a}/{b}|{n} 分钟 · {m} 种料|食材菜谱原名还是源数据的语言哈。",
    "正餐|汤|面包|零嘴|沙拉|蘸料|早饭|甜的|配菜|喝的"
],
  "en-x-memes": [
    "Fridge check|Certified recipe moments|Add loot|Find the loot, bro|Add the match|Our inventory|We are so back|It's so over|Filter arc|Where on Earth|Food tier|Time budget|All of it|Whatever|{n} min|{n} hr|Saved locally. W.|Show the recipes",
    "Recipe|Missing loot|We have it|Match|Required loot|None|This one, chief|Ingredients|There's more?!|GG|Switch the vibe|The lore|Recipe ranking|Main quest|Bro, no matches.|Add it|Bro opened the fridge and found absolutely nothing.",
    "{n} items|Remove {name}|Pick an ingredient down here.|Ingredient not found. It's over.|Missing {a} · matched {b}|Ingredient IDs only, not allergies or nutrition. No cap.|Show the loot list|Inventory is cooked|No recipes. Bruh.|Add ingredients first. Trust.|Change the filters, chief.|Back to the fridge|{n} recipes · {m} zero-match absolute Ls",
    "Version|Bro really ranked recipes by ingredients you DON'T have. No accounts, no internet. We live in a society.|Data|Dataset|Data license|Update check|Grab the new GitHub release and update manually.|Language|System default|{n} recipes|{n} countries|{a}/{b} missing|{n} min · {m} ingredients|Recipe and ingredient names retain the source language.",
    "Main|Soup|Bread|Snack|Salad|Sauce|Breakfast|Dessert|Side|Drink"
],
  "zh-Hans-x-chuuni": [
    "封印冰箱|禁忌料理典|召唤素材|搜寻魔导素材|契约匹配素材|已缔约素材|唤醒初始魔力|解除全部契约|筛选结界|异界国度|术式类型|施法时长|全域|任意|{n} 分钟|{n} 小时|记忆铭刻于此终端|开启料理禁典",
    "禁忌料理|缺失素材|已掌握|契约率|所需素材|虚无|选定术式|魔导素材|解锁更多|术式终了|切换光暗结界|吾之真名|禁典排序|异界之门|魔力感知失败，无匹配素材。|缔结契约|吾之冰箱尚处于虚无封印。",
    "{n} 种素材|解除 {name} 的契约|选择下列素材缔结契约。|感知不到该素材。|缺失 {a} · 契合 {b}|术式仅比对食材 ID，不检测过敏原或营养。|查阅素材卷轴|尚未缔约任何素材|禁典中无匹配料理|先召唤素材，方可启动术式。|重构筛选结界。|返回封印冰箱|{n} 道料理 · {m} 道完全未契约",
    "术式版本|吾乃冰箱深处的守印人。此禁典按缺失食材比例排列料理，无需账号或联网；虚无终将成为排序之力。|记忆卷轴|素材档案|卷轴许可|探查新版本|自 GitHub 下载新版本即可手动更新术式。|言灵|追随系统|{n} 道料理|{n} 个国度|缺失 {a}/{b}|{n} 分钟 · {m} 种素材|料理与食材真名保留源数据原文。",
    "主术式|秘汤|面包|点心|沙拉|秘制酱汁|晨之料理|甜品|副术式|灵药"
],
  "ja-x-chuuni": [
    "封印されし冷蔵庫|禁断のレシピ魔導書|素材を召喚|魔導素材を探索|一致素材と契約|契約済み素材|初期魔力を解放|全契約を解除|選別結界|異界の国|術式の属性|発動時間|全領域|指定なし|{n} 分|{n} 時間|記憶はこの端末に刻まれた|禁書を開く",
    "禁断の料理|欠けし素材|掌握済み|契約率|必要な素材|無|選ばれし術式|魔導素材|さらなる頁を解放|術式終了|光と闇を切り替える|我が真名|禁書の序列|次元の扉|魔力反応なし。一致する素材は存在しない。|契約せよ|我が冷蔵庫は虚無の封印を受けている。",
    "{n} 種の素材|{name} との契約を解除|下記の素材と契約せよ。|その素材の魔力を感知できない。|欠落 {a} · 一致 {b}|この術式は素材 ID のみを照合する。栄養やアレルギーは判定しない。|素材の巻物を読む|契約済み素材なし|禁書に該当する料理なし|まず素材を召喚せよ。|選別結界を再構築せよ。|封印冷蔵庫へ還る|{n} 件の料理 · 一致素材なし {m} 件",
    "術式版|ククク……我が禁書は欠けた素材の割合で料理を序列化する。アカウントも通信も不要だ。|記録|素材のデータ巻物|データの使用許諾|新たなる術式を探索|GitHub から新しい版を入手し手動で更新せよ。|言霊|システムに従う|{n} 件の料理|{n} の国|欠落 {a}/{b}|{n} 分 · {m} 種の素材|料理と食材の真名は元データの言語を保つ。",
    "主術式|秘伝のスープ|パン|間食|サラダ|秘伝のソース|朝の儀式|甘美なる菓子|副術式|幻の飲料"
],
  "zh-Hans-x-jiahao": [
    "孤独の冰箱|命运料理录|收集食材|追寻食材|收下命定食材|尚存的食材|重启序章|斩断羁绊|命运筛选|遥远的国度|料理类别|剩余时间|全部|听凭命运|{n} 分钟|{n} 小时|此世之记忆，仅存于本机|揭开料理序幕",
    "料理|缺失|尚存|契合|渴求|虚无|命定料理|食材|续写篇章|退下吧|昼夜切换|吾之来历|命运次序|世界入口|呵，竟无一食材与我契合。|收下|这冰箱，终究只剩虚无。",
    "{n} 份食材|舍弃 {name}|在下方选择你的命定食材。|找不到它，仿佛从未存在。|缺失 {a} · 契合 {b}|仅比较食材 ID，不检查过敏与营养。命运不能取代事实。|揭晓食材|冰箱空无一物|此处无料理|先收集食材，才能踏上旅途。|改变命运的筛选条件吧。|归于冰箱|{n} 道料理 · {m} 道与我毫无羁绊",
    "版本|世人只问自己能做什么料理，而我偏要寻找命运拿走的一切。此应用按缺少食材的比例排序，无需账号与网络。|记录|命运数据集|数据许可|寻找下一章|从 GitHub 下载新版本以手动更新。|语言之门|遵循系统|{n} 道料理|{n} 个国度|缺失 {a}/{b}|{n} 分钟 · {m} 种食材|料理和食材名称仍保留数据源原文。",
    "主料理|汤|面包|零食|沙拉|酱料|晨间料理|甜点|配菜|饮品"
  ],
  "tlh-x-lab": [
    "Soj polmeH Daq|vutmeH mIwmey|qurme' yIchel|qurme' yInej|qurme' rap yIchel|qurme'mey Daghajbogh|qurme'mey chovmeH tIwaH|Hoch yIteq|wIvmeH mIwmey|Sep|Soj Segh|poH|Hoch|vay'|{n} tup|{n} rep|De'wI'vamDaq pol|vutmeH mIwmey tIlegh",
    "vutmeH mIw|Hutlh|ghaj|rap|poQ|pagh|mIw DawIvbogh|qurme'mey|latlh tI'ang|rIn|nguvmey yIchoH|nIqHomvam|patlh cher|nIqHom 'ay'mey|qurme' rap tu'lu'be'.|yIchel|chIm Soj polmeH Daq.",
    "{n} qurme'mey|{name} yIteq|bIngDaq qurme' yIwIv.|qurme' tu'lu'be'.|{a} Hutlh · {b} rap|qurme' IDmey neH rapmoH. pIvghach pojbe'.|qurme'mey tIlegh|qurme' tu'lu'be'|mIw tu'lu'be'|qurme'mey tIchel.|mIwmey wIvmeH mIw yIchoH.|Soj polmeH Daq yIpoSmoH|{n} mIwmey · {m} rapbe'",
    "nIqHom mI'|qurme'mey Dathutlhbogh mI' lo' nIqHom. mab poQbe'; Internet poQbe'.|De'|De' tetlh|De' chaw'|nIqHom chu' yInej|GitHubvo' nIqHom chu' yISuq.|Hol|pat Hol|{n} mIwmey|{n} Sepmey|{a}/{b} Hutlh|{n} tup · {m} qurme'mey|mIw pongmey, qurme' pongmey je choHbe'lu'.",
    "Soj potlh|chatlh|tIr ngogh|Soj mach|naH Soj|chab Hlup|po Soj|Soj 'ey|Soj latlh|tlhutlhmeH Soj"
  ],
  "lzh-x-classic": [
    "食藏|食方|益食材|索食材|納合式之材|藏中所有|試例藏|悉除|擇選|邦國|膳類|時限|悉|不限|{n} 分|{n} 時|藏於此器|覽食方",
    "食方|所闕|所有|相合|所需|無|所擇食方|食材|更覽|畢|易明晦|志此器|次第之法|器中諸門|無合式之材。|納之|庖中無食矣。",
    "凡 {n} 件|除 {name}|請於下擇材。|未得此材。|闕 {a} · 合 {b}|惟驗食材之識號，非辨過敏與養生之法也。|覽食材|藏中無材|未覓食方|請先納材於藏。|更其篩選之法。|啟食藏|得 {n} 方 · {m} 方無一材相合",
    "版次|此器以所闕之材多寡為食方次序。無須立戶，亦毋須通網。|資料|資料之集|資料許可|察新篇|欲更其版，請自 GitHub 取新版而置之。|語言|從其器之語|食方 {n} 則|邦國 {n} 處|闕 {a}/{b}|{n} 分 · 材 {m} 種|食方與食材之名，悉仍原文。",
    "主膳|羹|麵包|小食|生菜|醬|朝食|甘饌|佐膳|飲"
  ],
  "eo": [
    "Manĝostoko|Receptoj|Aldoni ingrediencon|Serĉi ingrediencojn|Aldoni kongruan ingrediencon|En via manĝostoko|Provi ekzemplan stokon|Forigi ĉion|Filtriloj|Lando aŭ regiono|Tipo de plado|Tempo|Ĉiuj|Ajna|{n} min|{n} h|Konservita en ĉi tiu aparato|Vidi receptojn",
    "Recepto|Mankas|Disponeblaj|Kongruas|Bezonataj|Neniu|Elektita recepto|Ingrediencoj|Montri pli|Farita|Ŝanĝi etoson|Pri la aplikaĵo|Ordigmaniero|Sekcioj de la aplikaĵo|Neniu kongrua ingredienco.|Aldoni|Via manĝostoko estas malplena.",
    "{n} ingrediencoj|Forigi {name}|Elektu ingrediencon sube.|Ingredienco ne trovita.|{a} mankas · {b} kongruas|Komparas nur identigilojn de ingrediencoj. Ne kontrolas alergiojn aŭ nutradon.|Vidi ingrediencojn|Neniu ingredienco|Neniu recepto trovita|Aldonu ingrediencojn al via stoko.|Ĝustigu la receptofiltrilojn.|Malfermi manĝostokon|{n} rezultoj · {m} sen kongruaj ingrediencoj",
    "Versio|Receptoj estas ordigitaj laŭ la proporcio de mankantaj ingrediencoj. Konto kaj interreto ne necesas.|Datumoj|Datumaro|Permesilo de datumoj|Kontroli ĝisdatigojn|Elŝutu pli novan version de GitHub por permane ĝisdatigi.|Lingvo|Sistema lingvo|{n} receptoj|{n} landoj aŭ regionoj|{a}/{b} mankas|{n} min · {m} ingrediencoj|La nomoj de receptoj kaj ingrediencoj restas en la fonta lingvo.",
    "Ĉefplado|Supo|Pano|Manĝeto|Salato|Saŭco|Matenmanĝo|Deserto|Garnaĵo|Trinkaĵo"
  ],
  "jbo": [
    "lo cidja sorcu|lo te jukpa|jmina lo cidja pagbu|sisku lo cidja pagbu|jmina lo mintu cidja pagbu|lo cidja pagbu poi do ponse|troci lo mupli sorcu|vimcu ro da|lo cuxna tadji|lo gugde ja tutra|lo cidja klesi|lo temci|ro da|da|{n} mentu|{n} cacra|vreji vi le cabra|catlu lo te jukpa",
    "lo te jukpa|claxu|ponse|mintu|nitcu|no da|lo te jukpa poi se cuxna|lo cidja pagbu|catlu lo zmadu|mulno|galfi lo skari|lo samselpla|lo porsi tadji|lo samselpla pagbu|no cidja pagbu cu mintu|jmina|lo cidja sorcu cu kunti",
    "{n} cidja pagbu|vimcu {name}|ko cuxna lo cidja pagbu ne'i lo liste|na facki lo cidja pagbu|{a} claxu · {b} mintu|lo samselpla cu lanli lo cidja sinxa po'o .i na cipra lo ka bilma kei ja lo ka cidja|catlu lo cidja pagbu|no cidja pagbu|no te jukpa se facki|ko jmina lo cidja pagbu lo sorcu|ko galfi lo cuxna tadji|kalri lo cidja sorcu|{n} se facki · {m} no mintu cidja pagbu",
    "lo farvi namcu|lo te jukpa cu se porsi lo namcu be lo cidja pagbu poi do claxu .i na nitcu lo jaspu .a lo kibro|lo datni|lo datni gunma|lo datni curmi|sisku lo cnino samselpla|ko cpacu lo cnino samselpla la .gitxab.|lo bangu|lo ciste bangu|{n} te jukpa|{n} gugde ja tutra|{a}/{b} claxu|{n} mentu · {m} cidja pagbu|lo cmene be lo te jukpa .e lo cidja pagbu cu stali lo ka bangu lo krasi",
    "lo ralju cidja|lo stasu|lo nanba|lo cmalu cidja|lo salta|lo jisra cidja|lo cerni sanmi|lo titla cidja|lo sidju cidja|lo se pinxe"
  ],
  "yue": [
    "雪櫃|食譜|加食材|搵食材|加符合嘅食材|你有嘅食材|試吓範例食材|清晒|篩選|國家或地區|菜式類型|時間|全部|冇限制|{n} 分鐘|{n} 個鐘|已經儲喺呢部機|睇食譜",
    "食譜|欠缺|有齊|啱用|需要|冇|揀咗嘅食譜|食材|睇多啲|完成|轉主題|關於呢個 App|排序方式|App 分頁|搵唔到啱嘅食材。|加入|你個雪櫃空晒喇。",
    "{n} 項|移除 {name}|喺下面揀食材啦。|搵唔到呢種食材。|差 {a} · 啱用 {b}|淨係對照食材 ID，唔係用嚟檢查敏感或營養。|睇食材|仲未有食材|搵唔到食譜|先加啲食材入雪櫃啦。|改吓食譜篩選條件。|打開雪櫃|{n} 個結果 · {m} 個完全冇啱用嘅食材",
    "版本|按你差幾多食材嚟排列食譜，唔使開帳號，亦唔使上網。|資料|數據集|數據授權|睇吓有冇更新|喺 GitHub 下載新版就可以手動更新。|語言|跟系統|{n} 個食譜|{n} 個國家或地區|差 {a}/{b}|{n} 分鐘 · {m} 種食材|食譜同食材名保留原本資料嘅語言。",
    "主菜|湯|麵包|小食|沙律|醬汁|早餐|甜品|配菜|飲品"
  ],
  "en-x-lolcat": [
    "Fud stash|Resipeez|Add a fud|Find da fudz|Add matchin fud|Fudz u haz|Try sample fudz|Clear ALL da fudz|Furters|Cuntry or reejun|Type of nom|Timez|All|Anykind|{n} minz|{n} hourz|Saved on dis device|See da resipeez",
    "Resipee|No haz|Haz|Matchiez|Needz|Nuffin|Pick'd resipee|Fudz|Moar plz|Kthx|Change da colurz|Bout dis app|Rankin mode|App sekshunz|No matching fud, hooman.|Addz|Ur fud stash iz empty!",
    "{n} fudz|Remuv {name}|Pick a fud down thar.|No can find fud.|{a} no haz · {b} matchiez|Only matchin fud IDs, not alerjee or nutrishun checks.|See da fudz|No fudz in stash|No resipeez found|Put sum fudz in ur stash.|Change da furters.|Open fud stash|{n} resultz · {m} haz no matchin fud",
    "Vershun|Resipeez sorted by how many fudz u no haz. No akount, no interwebz needed.|Dataz|Data stash|Data lisens|Checkz fur updatez|Get a new vershun frum GitHub to update urself.|Langwidge|Systemz langwidge|{n} resipeez|{n} cuntries or reejunz|{a}/{b} no haz|{n} minz · {m} fudz|Resipee an ingrediant names stay in da original langwidge.",
    "Main nom|Soop|Bred|Snak|Salad|Saws|Brekkie|Dezert|Side nom|Drinkz"
  ],
  "en-x-pirate": [
    "Galley stores|Recipes o’ the seas|Stow an ingredient|Seek ye ingredients|Stow a matchin' ingredient|Yer provisions|Try a sample cargo|Clear the hold|Filters|Port or realm|Kind o' grub|Time at sea|All aboard|Any|{n} min|{n} bells|Stowed aboard this vessel|Spy the recipes",
    "Recipe|Missin'|Aboard|Matchin'|Needed|Naught|Chosen recipe|Provisions|Show more treasure|Aye, done|Change the colours|About this vessel|Order o' the list|Ship's sections|No matchin' provisions, matey.|Stow it|Arrr, yer galley be empty.",
    "{n} provisions|Cast off {name}|Choose a provision below, matey.|That provision be lost at sea.|{a} missin' · {b} matchin'|Only ingredient IDs be compared, not allergies or nutrition, matey.|Spy the provisions|No provisions aboard|No recipes in sight|Stow some grub in yer hold.|Adjust yer recipe filters.|Open the galley|{n} findings · {m} with no matchin' grub",
    "Version|Recipes be ranked by the share o' provisions ye be lackin'. No account nor internet be needed.|Records|Data cargo|Data licence|Spy fer updates|Fetch a newer version from GitHub to update by hand.|Tongue|Ship's default tongue|{n} recipes|{n} ports or realms|{a}/{b} missin'|{n} min · {m} provisions|Recipe and ingredient names keep their source tongue.",
    "Main grub|Stew|Hardtack|Nibble|Salad|Sauce|Mornin' grub|Sweet treasure|Side grub|Grog"
  ],
  "en-x-bard": [
    "Thy pantry|Book of recipes|Add a victual|Seek thy victuals|Add the fitting victual|Victuals thou hast|Essay a sample pantry|Clear all forthwith|Selections|Land or realm|Kind of dish|Time|All|Any|{n} min|{n} hours|Safely kept upon this device|Behold the recipes",
    "Recipe|Lacking|At hand|Concordant|Requisite|None|Thy chosen recipe|Victuals|Show yet more|It is done|Change the hue|Concerning this instrument|Order of reckoning|Parts of this instrument|No fitting victual is found.|Add it|Alas! Thy pantry standeth empty.",
    "{n} victuals|Take away {name}|Pray, choose a victual below.|This victual is not found.|{a} lacking · {b} agreeing|Only the marks of ingredients are compared; no trial of allergy or nourishment.|Behold the victuals|No victuals at hand|No recipes are found|Pray, furnish thy pantry with victuals.|Amend thine assortment of recipes.|Open thy pantry|{n} findings · {m} without a fitting victual",
    "Version|Recipes are ordered by the proportion of victuals thou lackest. No account nor internet is required.|Records|Compendium of data|Licence of data|Seek a newer edition|Fetch a newer edition from GitHub to amend this instrument by hand.|Tongue|Tongue of the system|{n} recipes|{n} lands or realms|{a}/{b} lacking|{n} min · {m} victuals|The names of recipes and victuals remain in their original tongue.",
    "Chief dish|Pottage|Bread|Morsel|Sallet|Sauce|Morning fare|Sweetmeat|Accompaniment|Draught"
  ],
  "ang-x-lab": [
    "Metehord|Metetǣcinga|Tōdō metes dǣl|Sēc metes dǣlas|Tōdō gerisendne dǣl|Mettas þe þū hæfst|Fanda þǣre bysne|Āweg dō eall|Gecoren þing|Land oþþe rīce|Metes cynn|Tīd|Eall|Ǣnig|{n} min|{n} h|Geheald on þissum tōle|Geseoh metetǣcinga",
    "Metetǣcing|Wan|On handa|Gelīc|Nēodþearf|Nāwiht|Gecoren metetǣcing|Metes dǣlas|Mā ætīew|Gedōn|Hīw wend|Be þissum tōle|Endebyrdnes|Tōles dǣlas|Nān gelīc metes dǣl ne funden.|Tōdō|Þīn metehord is ǣmtig.",
    "{n} metes dǣlas|Āweg dō {name}|Ceos metes dǣl her under.|Metes dǣl ne funden.|{a} wan · {b} gelīc|Metes tācna āna beoþ wiðmetene; nā hǣlu ne meteþearf is gescēawod.|Geseoh metes dǣlas|Nān mete|Nān metetǣcing funden|Tōdō mete tō þīnum horde.|Wend þā gecorena þing.|Opena metehord|{n} fundena · {m} būtan gelīcum mete",
    "Edniwung|Metetǣcinga beoþ gesette be wanum metes dǣlum. Ne þearft þū naman ne webbes bend.|Gewritu|Gewritset|Gewrites lēaf|Sēc nīwe edniwunga|Feta nīwre edniwunge of GitHub and niwa þis tōl.|Sprǣc|Tōles sprǣc|{n} metetǣcinga|{n} land oþþe rīcu|{a}/{b} wan|{n} min · {m} metes dǣlas|Metetǣcinga and metes dǣla naman wuniaþ on þǣre frumlican sprǣce.",
    "Heafodmete|Briw|Hlāf|Lȳtel mete|Wyrtmete|Sūfel|Undernmete|Swēte mete|Sīdemete|Drinc"
  ],
  "en-x-anglish": [
    "Foodhold|Foodcrafts|Add a foodstuff|Look for foodstuffs|Add fitting foodstuff|In your foodhold|Try a byword foodhold|Clear all|Sifters|Land or shire|Kind of meal|Time|All|Any|{n} min|{n} h|Kept on this tool|See foodcrafts",
    "Foodcraft|Lacking|At hand|Fitting|Needed|None|Chosen foodcraft|Foodstuffs|Show more|Done|Shift the looks|About this tool|Rank by|Tool bays|No fitting foodstuffs.|Add|Your foodhold is empty.",
    "{n} foodstuffs|Take away {name}|Choose a foodstuff below.|Foodstuff not found.|{a} lacking · {b} fitting|Only foodstuff marks are matched. No sickness or wholesomeness check.|See foodstuffs|No foodstuffs|No foodcrafts found|Add foodstuffs to your hold.|Shift the foodcraft sifters.|Open foodhold|{n} findings · {m} without fitting foodstuffs",
    "Build|Foodcrafts are ranked by the share of foodstuffs you lack. No sign-in or web link needed.|Writs|Writ hoard|Rights of use|Look for newer builds|Fetch a newer build from GitHub to bring this tool up to date by hand.|Tongue|Tool's own tongue|{n} foodcrafts|{n} lands or shires|{a}/{b} lacking|{n} min · {m} foodstuffs|Foodcraft and foodstuff names stay in their first tongue.",
    "Main meal|Broth|Bread|Bite|Leaf bowl|Dressing|Morning meal|Sweetmeat|Side dish|Drink"
  ],
  "en-x-american": [
    "FRIDGE|Recipes, dude|Add some grub|Find your grub|Add the matching stuff|What's in the fridge|Load the demo fridge|Wipe it all|Filters|Country or area|What's cookin'|Time|Everything|Whatever|{n} min|{n} hours|Saved right here, buddy|Check out the recipes",
    "Recipe|Nope, missing|Got it|Matched|Gotta have|Nada|Your pick|Ingredients|Gimme more|HECK YEAH|Switch the vibe|About this thing|Rank it|App sections|No matching grub, dude.|Throw it in|BRO. This fridge is EMPTY.",
    "{n} things|Get {name} outta here|Pick some grub down below.|Can't find that grub.|{a} missing · {b} got it|We're just matching ingredient IDs, not checking allergies or nutrition.|Show me the grub|No grub here|No recipes, buddy|Throw some groceries in that fridge!|Tweak your filters.|Open the fridge|{n} results · {m} with ZERO matches",
    "Version|Rank recipes by what you don't have. NO account. NO internet. Let's go!|Data|Data set|Data rights|Check for updates|Grab a new version from GitHub to update it yourself.|Language|System default|{n} recipes|{n} countries or areas|{a}/{b} missing|{n} min · {m} ingredients|Recipe and ingredient names stay in the source language.",
    "Main event|Soup, dude|Bread|Snack time|Salad|Sauce|BREAKFAST|Dessert|Sides|Drinks"
  ],
  "zh-Hans-x-sino": [
    "熊猫粮仓|八大菜系|添点食材|五湖四海寻食材|把合适的食材放进来|粮仓现有食材|来一份示例菜单|清空粮仓|择菜条件|国家或地区|菜式类别|下厨耗时|全都要|随意|{n} 分钟|{n} 小时|食材账本存于本机|开席看食谱",
    "菜谱|粮草告急|粮草充足|对上号了|必备食材|空空如也|本次钦点菜式|食材清单|再来一笼|好嘞，收工|切换灯笼明暗|本店介绍|菜谱排列方式|饭馆各区|找了一圈，没找到合适食材。|来一份|斗笠已戴好，粮仓却空空如也。",
    "{n} 份食材|把 {name} 撤下|请在下面点选食材。|翻遍菜市场也没找到。|尚缺 {a} · 已有 {b}|只按食材编号对照，不做过敏或营养检查。|看食材账本|粮仓空了|未找到菜谱|请先补充粮草，再闯江湖。|换一换择菜条件。|打开熊猫粮仓|{n} 道菜 · {m} 道无一味食材对上",
    "版本|按缺少食材的比例排列菜谱。戴斗笠、端茶碗、舞功夫都可以，但不用账号和网络。|数据账本|数据清册|数据许可|检查新版|请到 GitHub 取新版，手动更新。|语言选择|跟随系统|{n} 道菜谱|{n} 个国家或地区|缺少 {a}/{b}|{n} 分钟 · {m} 味食材|菜名和食材名沿用原始数据名称。",
    "主菜|老火汤|包子面包|茶馆小吃|凉拌菜|秘制酱料|早茶|甜点|佐餐小菜|茶饮"
  ],
  "zh-Hans-x-libai": [
    "月下粮仓|天下食方|添一味|寻百味|纳入合味|吾有之味|试一席珍馐|挥袖尽去|择味|山河之国|席间之肴|烹调之时|天地皆纳|任君所择|{n} 分|{n} 时|此间长藏|展卷览食方",
    "食方|尚缺|已备|相逢|所求|无可觅|今宵所选|百味食材|更览一卷|且罢|明月换星辰|此间何物|列味之序|两处分舟|寻遍山海，未见合味。|添之|举箸欲尝天下味，开厨方觉此间空。",
    "已有 {n} 味|辞别 {name}|君且于下择一味。|千里寻味，终不可见。|尚缺 {a} · 已逢 {b}|此间惟按食材编号相合，非医者之过敏营养之验。|展览百味|空厨无味|遍寻千方，未有合者|且添百味入吾仓。|另择山河之肴。|开启月下粮仓|寻得 {n} 方 · {m} 方无味相逢",
    "新卷|循所缺之味多寡，列天下食方。无须开户，无须联网，独坐月下亦可览。|百味之籍|食材籍册|籍册之许可|访新卷|欲见新篇，且向 GitHub 取之，手动更新。|言语流光|随此器之语|{n} 卷食方|{n} 方山河|尚缺 {a}/{b}|{n} 分 · {m} 味食材|食方与食材之名，仍依其原卷。",
    "席间主肴|一盏热羹|麦香之饼|闲时小食|翠叶凉盘|百味之酱|朝霞之食|甜梦佳肴|佐席佳肴|清泉之饮"
  ],
  "en-x-emoji": [
    "🧊📦|🍲📖|➕🥕|🔎🥕|➕✅🥕|🧊✅🥕|🧪🧊🥕|🗑️📦|🔎⚙️|🌍|🍽️|⏱️|🌐|🔓|{n} ⏱️|{n} 🕐|💾📱|👀🍲",
    "🍲|❌|✅|🤝|📋|🚫|🎯🍲|🥕🍅|➕📜|✅|🌗|ℹ️📱|📊↕️|🧭|🔎❌🥕|➕|🧊🈳",
    "{n} 🥕|➖ {name}|👇🥕👆|🔎❌🥕|❌ {a} · ✅ {b}|🔢🥕✅ · 🚫🩺|👀🥕|🧊🈳|🔎❌🍲|➕🥕🧊|⚙️🔎|🧊📂|🔎 {n} 🍲 · {m} ❌🥕",
    "🔢|🍲📊❌🥕 · 🚫👤 · 🚫🌐|📊|📚📊|📄🔐|🔎🔄|⬇️ GitHub 🔄|🗣️🌍|⚙️🌍|{n} 🍲|{n} 🌍|❌ {a}/{b}|{n} ⏱️ · {m} 🥕|🍲🥕📛 = 📚📊",
    "🍽️|🥣|🍞|🍿|🥗|🥫|🌅🍳|🍰|🍚|🥤"
  ],
  "zh-Hans-x-waste": [
    "冰箱（装东西的箱）|食谱（谱就是食谱）|添加食材进去|搜索要找的食材|加上能加的食材|已经拥有的现有食材|尝试试用示例|全部清空至空|筛选出筛过的选项|国家或国家所在地区|吃的东西的类型|花费的耗时|所有全部|没有限制的不限|耗时 {n} 分钟|耗时 {n} 小时|保存在本机这台机器里|查看可看的食谱",
    "食谱|缺少还没有的|拥有已经有的|匹配上的匹配|需要所需的|没有任何一个|已选中的选项|作为食材的食材|显示尚未显示的更多|完成已经完成|更换另一主题|关于这个应用本身|排序的排列方式|应用中的应用分区|没找到就是没有找到匹配食材。|添加进去|冰箱为空，说明冰箱里没有东西。",
    "共有 {n} 项之多|移除不再保留的 {name}|从下方的下面选择食材。|未找到要找的食材。|缺少 {a} · 已匹配 {b}|食材编号对照编号，没有进行未进行的过敏和营养检查。|查看食材的详情|没有任何食材存在|未找得能找到的食谱|请把想添加的食材添加进去。|调整需要调整的筛选。|打开尚未打开的冰箱|共 {n} 个结果 · {m} 个没有匹配的食材",
    "当前版本号|按照缺少多少食材的比例来排列食谱。无需账号就是不用账号，不联网就是不用联网。|作为数据的数据|包含数据的数据集|数据的许可授权|检查有没有更新出现|下载 GitHub 上的新版本，以新版本替换旧版本，即手动更新。|说话的语言|系统默认的默认值|总计 {n} 道食谱|总计 {n} 个国家或地区|还缺少 {a}/{b}|耗时 {n} 分钟 · 有 {m} 种食材|名称保持原名，所以没有把名称换成新名字。",
    "主菜|汤类的汤|面包类面包|小吃的小吃|沙拉|酱汁的酱汁|早上吃的早餐|甜的甜点|搭配的配菜|喝的饮品"
  ],
  "en-x-corp": [
    "Inventory Operations|Culinary Portfolio|Initiate ingredient acquisition|Discover ingredient candidates|Onboard matching ingredient|Current inventory assets|Deploy sample inventory|Decommission all inventory|Optimization criteria|Market or region|Meal vertical|Time horizon|Full scope|Unrestricted|{n} min|{n} h|Retained on local infrastructure|Explore culinary opportunities",
    "Portfolio item|Supply gap|On hand|Aligned|Requirements|No applicable items|Selected opportunity|Input resources|Expand result pipeline|Action completed|Adjust visual strategy|Platform overview|Ranking methodology|Operational areas|No matching resources identified.|Onboard|Inventory throughput is currently zero.",
    "{n} inventory units|Offboard {name}|Select an input resource below.|Resource lookup yielded no result.|{a} supply gap · {b} aligned|Matching covers ingredient identifiers only; allergy and nutrition assessments are out of scope.|View input requirements|No inventory assets|No culinary opportunities found|Initiate resource acquisition.|Recalibrate the selection criteria.|Open inventory operations|{n} opportunities · {m} with zero resource alignment",
    "Release version|Opportunities are prioritized by the proportion of input requirements not met by existing inventory. No account or connectivity dependencies.|Data assets|Data portfolio|Data usage terms|Identify available updates|Acquire a newer GitHub release to deploy an update manually.|Language framework|System baseline|{n} opportunities|{n} markets or regions|{a}/{b} unmet|{n} min · {m} requirements|Source names are retained for data lineage.",
    "Core deliverable|Liquid meal solution|Baked staple|Interim consumption|Fresh-input mix|Flavor enabler|Morning deliverable|Sweet outcome|Supporting deliverable|Hydration solution"
  ],
  "en-x-brainrot": [
    "Fridge check|Recipe rizz|Spawn a food item|Find the grub fr|Add that matching grub|Your food loadout|Load the demo inventory|Delete the whole loadout|Filter the vibe|Country or region|Meal vibe|Time check|Everything fr|Anything, bro|{n} min|{n} hours|Saved on this device, no cap|See the recipes",
    "Recipe|Missing (L)|Got it (W)|Matched, W|Need this|Nothing, bro|Selected recipe|Food items|More pls|W, done|Change the vibe|About this app|Ranking check|App sections|No matching food, we're cooked.|Add it|Bro, your fridge got negative aura. You're cooked 💀",
    "{n} items|Yeet {name}|Pick some food below fr.|Food item not found, bruh.|{a} missing · {b} matched|Just matching food IDs, not doing allergy or nutrition checks.|Check the food list|Zero food aura|No recipes, big L|Spawn food in your fridge first.|Fix those filters, bro.|Open the fridge|{n} results · {m} with zero matching food",
    "Version|Rank recipes by the food you don't have. No account or internet, no cap.|Data|Data stash|Data rights|Check the update drop|Grab the newer GitHub release to update manually.|Language vibe|Default system vibe|{n} recipes|{n} countries or regions|{a}/{b} missing|{n} min · {m} food items|Recipe and food names stay in the original data language.",
    "Main character meal|Soup arc|Bread meta|Snack check|Salad arc|Sauce buff|Breakfast grind|Dessert W|Side quest|Drink check"
  ],
  "en-x-ai": [
    "{\"view\":\"pantry\"}|{\"view\":\"recipes\"}|{\"op\":\"ingredient.add\"}|{\"op\":\"ingredient.search\"}|{\"op\":\"ingredient.add_match\"}|{\"data\":\"inventory\"}|{\"op\":\"load_sample\"}|{\"op\":\"clear_all\"}|{\"view\":\"filters\"}|{\"field\":\"country\"}|{\"field\":\"meal_type\"}|{\"field\":\"time\"}|{\"filter\":\"all\"}|{\"filter\":\"any\"}|{\"minutes\":{n}}|{\"hours\":{n}}|{\"storage\":\"local\"}|{\"op\":\"recipes.open\"}",
    "{\"type\":\"recipe\"}|{\"status\":\"missing\"}|{\"status\":\"available\"}|{\"status\":\"matched\"}|{\"status\":\"required\"}|{\"value\":null}|{\"object\":\"selected_recipe\"}|{\"field\":\"ingredients\"}|{\"op\":\"next_page\"}|{\"status\":\"done\"}|{\"op\":\"theme.toggle\"}|{\"view\":\"about\"}|{\"field\":\"ranking_mode\"}|{\"view\":\"sections\"}|{\"status\":\"not_found\",\"type\":\"ingredient\"}|{\"op\":\"add\"}|{\"status\":\"error\",\"reason\":\"PANTRY_EMPTY\"}",
    "{\"count\":{n}}|{\"op\":\"remove\",\"name\":{name}}|{\"instruction\":\"select_ingredient_below\"}|{\"status\":\"error\",\"reason\":\"INGREDIENT_NOT_FOUND\"}|{\"missing\":{a},\"matched\":{b}}|{\"scope\":\"ingredient_ids_only\",\"allergy_check\":false,\"nutrition_check\":false}|{\"op\":\"ingredients.open\"}|{\"status\":\"empty\",\"resource\":\"pantry\"}|{\"status\":\"not_found\",\"resource\":\"recipes\"}|{\"instruction\":\"add_ingredients\"}|{\"instruction\":\"adjust_filters\"}|{\"op\":\"pantry.open\"}|{\"results\":{n},\"zero_matches\":{m}}",
    "{\"field\":\"version\"}|{\"task\":\"rank_recipes_by_missing_ingredients\",\"account\":false,\"network\":false}|{\"field\":\"data\"}|{\"field\":\"dataset\"}|{\"field\":\"data_license\"}|{\"op\":\"updates.check\"}|{\"instruction\":\"download_newer_release_from_github\"}|{\"field\":\"language\"}|{\"language\":\"system\"}|{\"recipes\":{n}}|{\"countries\":{n}}|{\"missing\":{a},\"total\":{b}}|{\"minutes\":{n},\"ingredients\":{m}}|{\"catalog_names\":\"source_language\"}",
    "{\"category\":\"main\"}|{\"category\":\"soup\"}|{\"category\":\"bread\"}|{\"category\":\"snack\"}|{\"category\":\"salad\"}|{\"category\":\"sauce\"}|{\"category\":\"breakfast\"}|{\"category\":\"dessert\"}|{\"category\":\"side\"}|{\"category\":\"drink\"}"
  ],
  "grc": [
    "Ἀποθήκη σίτων|Συντάξεις μαγειρικαί|Πρόσθες σιτίον|Ζήτει τὰ σιτία|Πρόσθες τὸ ἁρμόζον σιτίον|Τὰ σιτία ἃ ἔχεις|Πειρῶ παραδείγματος|Πάντα ἆρον|Ἐκλογαί|Χώρα ἢ τόπος|Εἶδος δείπνου|Χρόνος|Πάντα|Ὁτιοῦν|{n} λεπτά|{n} ὧραι|Ἐν τῷδε τῷ ὀργάνῳ φυλάττεται|Ἴδε τὰς συντάξεις",
    "Σύνταξις|Ἐνδεῆ|Παρόντα|Σύμφωνα|Χρήσιμα|Οὐδέν|Ἡ ἐκλελεγμένη σύνταξις|Σιτία|Δεῖξον πλείω|Τέλος|Ἄμειψον τὸ χρῶμα|Περὶ τοῦ ὀργάνου|Τάξις|Μέρη τοῦ ὀργάνου|Οὐδὲν ἁρμόζον σιτίον εὑρέθη.|Πρόσθες|Ἡ ἀποθήκη κενή ἐστιν.",
    "{n} σιτία|Ἆρον {name}|Ἐκλέξαι σιτίον κάτωθεν.|Σιτίον οὐχ εὑρέθη.|{a} λείπει · {b} συμφωνεῖ|Τὰ σημεῖα τῶν σιτίων μόνον συγκρίνει· οὐκ ἰατρικὴ ἐξέτασις.|Ἴδε τὰ σιτία|Οὐδὲν σιτίον|Οὐδεμία σύνταξις εὑρέθη|Πρόσθες σιτία εἰς τὴν ἀποθήκην.|Ἄλλαξον τὰς ἐκλογάς.|Ἄνοιξον τὴν ἀποθήκην|{n} εὑρέματα · {m} ἄνευ συμφώνων σιτίων",
    "Ἔκδοσις|Αἱ συντάξεις τάττονται κατὰ τὸ μέρος τῶν σιτίων ὧν στερεῖ. Οὐ δεῖ λογαριασμοῦ οὐδὲ δικτύου.|Δεδομένα|Σύνολον δεδομένων|Ἄδεια χρήσεως|Ζήτει νεωτέραν ἔκδοσιν|Λάβε νεωτέραν ἔκδοσιν ἀπὸ GitHub.|Γλῶσσα|Γλῶσσα τοῦ συστήματος|{n} συντάξεις|{n} χῶραι ἢ τόποι|{a}/{b} λείπει|{n} λεπτά · {m} σιτία|Τὰ ὀνόματα τῶν σιτίων καὶ συντάξεων μένει ἐν τῇ πρώτῃ γλώττῃ.",
    "Κύριον ἔδεσμα|Ζωμός|Ἄρτος|Μικρὸν ἔδεσμα|Λάχανα|Ζωμὸς ἐπιχύματος|Ἀκράτισμα|Γλύκυσμα|Προσφάγιον|Πόμα"
  ],
  "la": [
    "Promptuarium|Praecepta culinaria|Adde materiam cibariam|Quaere materias|Adde materiam congruentem|Quae in promptuario habes|Proba exemplum promptuarii|Omnia remove|Selectio|Regio vel civitas|Genus cibi|Tempus|Omnia|Quodlibet|{n} min|{n} horae|In hoc instrumento servatur|Vide praecepta",
    "Praeceptum|Desunt|Praesto|Congruunt|Necessaria|Nulla|Praeceptum electum|Materiae cibariae|Plura ostende|Perfectum est|Muta colores|De hoc instrumento|Ordo|Partes instrumenti|Nulla materia congruens inventa est.|Adde|Promptuarium tuum vacuum est.",
    "{n} materiae|Remove {name}|Elige materiam infra.|Materia non inventa.|{a} desunt · {b} congruunt|Tantum indicia materiarum comparantur; non est examen allergiarum aut nutritionis.|Vide materias|Nullae materiae|Nulla praecepta inventa|Adde materias in promptuarium.|Muta selectiones praeceptorum.|Aperi promptuarium|{n} inventa · {m} sine materiis congruentibus",
    "Editio|Praecepta ordinantur secundum partem materiarum quae desunt. Neque ratio personalis neque nexus interretialis opus est.|Data|Collectio datorum|Licentia datorum|Quaere editionem novam|Deduc editionem recentiorem e GitHub ut eam manu instituas.|Lingua|Lingua systematis|{n} praecepta|{n} regiones vel civitates|{a}/{b} desunt|{n} min · {m} materiae|Nomina praeceptorum et materiarum in lingua originis manent.",
    "Ferculum principale|Ius|Panis|Cibus parvus|Herbae|Condimentum|Ientaculum|Dulcia|Ferculum adiunctum|Potus"
  ],
  "non": [
    "Matforði|Matargerðir|Bæt við mat|Leita at mat|Bæt við samsvarandi mat|Matr í forða þínum|Reyn dæmi um forða|Tak allt brott|Val|Land eða hérað|Matar kyn|Tími|Allt|Hvat sem er|{n} min|{n} stundir|Geymt á þessu tæki|Sjá matargerðir",
    "Matargerð|Vantar|Til staðar|Samræmi|Þörf|Engi|Valin matargerð|Matsefni|Sýn meira|Lokit|Breyt liti|Um þetta tæki|Röð|Hlutar tækis|Engi samsvarandi matr fannst.|Bæt við|Matforði þinn er tómr.",
    "{n} matsefni|Tak brott {name}|Kjós matsefni hér neðan.|Matsefni fannst eigi.|{a} vantar · {b} samræmi|Einungis merki matsefna eru borin saman; eigi læknispróf um ofnæmi eða næringu.|Sjá matsefni|Engi matr í forða|Engar matargerðir fundust|Bæt mat í forða þinn.|Breyt vali matargerða.|Opna matforða|{n} fundin · {m} án samsvarandi matar",
    "Gerð|Matargerðir eru settar í röð eftir þeim mat er þik vantar. Eigi þarf nafn né vef.|Vitni|Safn gagna|Leyfi gagna|Leita nýrrar gerðar|Sæk nýrri gerð af GitHub.|Tunga|Tunga tækis|{n} matargerðir|{n} lönd eða héruð|{a}/{b} vantar|{n} min · {m} matsefni|Nöfn matargerða ok matar halda upprunalegri tungu.",
    "Höfuðmál|Soð|Brauð|Lítill matr|Grœnmeti|Soðning|Morgunverðr|Sætr matr|Meðmatr|Drykkr"
  ],
  "tpi": [
    "Stua bilong kaikai|Ol resipi|Putim kaikai i go insait|Painim kaikai|Putim kaikai i stret|Kaikai yu gat pinis|Traim eksampel stua|Rausim olgeta|Ol filta|Kantri o hap|Kain kaikai|Taim|Olgeta|Wanem kain|{n} minit|{n} aua|I stap long dispela divais|Lukim ol resipi",
    "Resipi|I sot|I stap|I stret|I mas i stap|Nogat|Resipi yu makim|Ol samting bilong kaikai|Soim sampela moa|Pinis|Senisim kala|Long dispela app|Oda bilong resipi|Ol hap bilong app|Nogat kaikai i stret.|Putim|Stua bilong yu i nating.",
    "{n} samting|Rausim {name}|Makim wanpela kaikai long daun.|Mipela i no painim dispela kaikai.|{a} i sot · {b} i stret|Mipela i skelim ID bilong kaikai tasol, i no sekim alaji o gutpela kaikai.|Lukim ol samting bilong kaikai|Nogat kaikai|Nogat resipi i kamap|Putim kaikai long stua bilong yu.|Senisim ol filta bilong resipi.|Opim stua|{n} risal · {m} i nogat kaikai i stret",
    "Vesen|Ol resipi i stap long oda bilong hamas kaikai yu no gat. Yu no nidim akaun o intanet.|Data|Hip data|Laikens bilong data|Sekim ol apdet|Daunlodim nupela vesen long GitHub bilong apdetim.|Tokples|Tokples bilong sistem|{n} resipi|{n} kantri o hap|{a}/{b} i sot|{n} minit · {m} samting bilong kaikai|Nem bilong resipi na kaikai i stap long tokples bilong as bilong data.",
    "Bikpela kaikai|Sup|Bret|Liklik kaikai|Salet|Sos|Moning kaikai|Swit kaikai|Kaikai bilong sait|Dring"
  ],
  "zh-Hans-x-service": [
    "亲亲的冰箱|为您推荐的食谱|请添加食材哦|请问您想找什么食材呢|为您添加匹配食材|您目前已有的食材|亲亲试用一下示例食材吧|为您清空全部|为您筛选|请选择国家或地区|请选择餐食类型|请选择时间|全部都可以哦|不限哦|{n} 分钟|{n} 小时|已为您保存在此设备|亲亲请查看食谱",
    "食谱哦|暂时缺少|目前已有|为您匹配|所需食材|暂时没有哦|您当前选中的食谱|所需食材清单|为您查看更多|好的呢|为您切换主题|关于本应用|为您排序|应用分区|亲亲，暂时没有找到匹配食材哦。|为您添加|亲亲，您的冰箱目前暂未检测到食材哦～",
    "目前有 {n} 项哦|为您移除 {name}|亲亲，请在下方选择食材哦。|抱歉，暂未找到该食材哦。|暂时缺少 {a} · 已为您匹配 {b}|亲亲，目前仅核对食材编号哦，并非过敏或营养检查。|为您展示食材|暂时没有食材哦|抱歉，暂未找到食谱。|亲亲，请先添加食材哦。|建议您调整一下筛选条件哦。|为您打开冰箱|为您找到 {n} 个结果 · {m} 个暂时无匹配食材",
    "当前版本|亲亲，本应用按缺少食材比例为您排列食谱哦，无需账号或网络。|相关数据|数据集哦|数据授权|为您检查更新|亲亲，可以前往 GitHub 下载新版手动更新哦。|请选择语言|跟随系统哦|为您提供 {n} 道食谱|涵盖 {n} 个国家或地区|暂时缺少 {a}/{b}|约 {n} 分钟 · {m} 种食材|亲亲，食谱和食材名称暂按原始数据语言显示哦。",
    "主菜哦|汤品哦|面包哦|小吃哦|沙拉哦|酱料哦|早餐哦|甜点哦|配菜哦|饮品哦"
  ],
  "zh-Hans-x-click": [
    "震惊冰箱|食谱真相|万万没想到，添加食材|究竟有哪些食材？搜索|点击添加竟然匹配的食材|冰箱里的惊人食材|试试令人意外的示例|震惊！一次清空全部|真相筛选|竟是这些国家或地区|菜式大揭秘|耗时竟是|居然全部|竟不限时|竟要 {n} 分钟|竟要 {n} 小时|数据竟然只存本机|必看！食谱揭秘",
    "惊人食谱|竟然缺少|居然已有|匹配内幕|竟需要|竟然没有|本期揭秘食谱|食材大起底|点击查看更多真相|完结！|主题大反转|关于本应用的真相|排名幕后|页面揭秘|万万没想到，食材竟没有匹配！|点击添加|震惊！打开冰箱之后，食材竟全部缺席！",
    "竟然有 {n} 项|点击移除 {name}|下一步竟是选择食材！|搜索结果令人意外：未找到食材。|竟缺 {a} · 居然匹配 {b}|食材匹配的真相：仅对照 ID，不检查过敏或营养。|揭秘食材列表|竟然没有食材|惊人结果：未找到食谱|下一步竟是添加食材！|筛选条件可以这样调整！|揭开冰箱的真相|竟有 {n} 个结果 · {m} 个无匹配",
    "版本大揭秘|真相来了！食谱按缺少食材比例排名，无需账号或联网。|数据揭秘|数据集大起底|数据授权真相|震惊，检查更新|竟然可以从 GitHub 下载新版手动更新！|语言揭秘|居然跟随系统|竟收录 {n} 道食谱|竟涵盖 {n} 个国家或地区|竟缺 {a}/{b}|耗时竟 {n} 分钟 · {m} 种食材|菜谱和食材的名字竟然保留原始语言！",
    "主菜大揭秘|汤品的真相|面包大起底|竟是小吃|沙拉内幕|酱料大揭秘|早餐令人意外|甜点真相|配菜揭秘|饮品大起底"
  ],
  "en-x-singlish": [
    "Fridge stock|Recipes|Add ingredient|Find ingredient|Add the matching one|What you got|Try sample stock|Clear everything|Filters|Country or region|Meal type|Time|All|Anything also can|{n} min|{n} hours|Saved on this device|See recipes",
    "Recipe|Don't have|Got|Match|Need|Don't have any|Selected recipe|Ingredients|Show more lah|Done already|Change theme|About this app|Rank by|App sections|Cannot find matching ingredient.|Add|Fridge empty already lah.",
    "{n} ingredients|Remove {name}|Choose the ingredient below.|Cannot find ingredient leh.|{a} missing · {b} got|Match ingredient ID only, not allergy or nutrition check, ah.|See ingredients|No ingredients yet|No recipe found|Add some ingredients first lor.|Change the filters can.|Open fridge stock|{n} results · {m} got no matching ingredient",
    "Version|Recipes ranked by how many ingredients you don't have. No account, no internet also can.|Data|Dataset|Data licence|Check update|Download newer version from GitHub, then update yourself.|Language|System default|{n} recipes|{n} countries or regions|{a}/{b} missing|{n} min · {m} ingredients|Recipe and ingredient names still in the original language.",
    "Main dish|Soup|Bread|Snack|Salad|Sauce|Breakfast|Dessert|Side dish|Drink"
  ],
  "jam": [
    "Food store|Resipi dem|Put in ingredient|Luk fi ingredient|Put in di matching ingredient|Weh yuh gat|Try di sample food store|Tek out everyting|Filtas|Country or region|Kain a food|Time|Everyting|Any one|{n} min|{n} hour|Save pon dis device|Luk pon di resipi dem",
    "Resipi|Short|Deh yah|Match|Need|Nuttin|Resipi weh yuh pick|Ingredient dem|Show more|Done|Change di theme|Bout dis app|Order|App part dem|Nuh ingredient nuh match.|Put in|Yuh food store empty.",
    "{n} ingredient|Tek out {name}|Pick one ingredient down yah.|Wi nuh find di ingredient.|{a} short · {b} match|A jus ingredient ID wi match. Wi nuh check food allergy or nutrition.|Luk pon di ingredient dem|Nuh ingredient|Wi nuh find no resipi|Put some ingredient eena yuh food store.|Change di resipi filta dem.|Open di food store|{n} result · {m} wid no matching ingredient",
    "Version|Wi rank di resipi dem by di amount a ingredient yuh nuh gat. Yuh nuh need account or internet.|Data|Dataset|Data licence|Check fi update|Download di new version from GitHub fi update it yuhself.|Language|System language|{n} resipi|{n} country or region|{a}/{b} short|{n} min · {m} ingredient|Di resipi an ingredient name dem stay eena di original language.",
    "Main food|Soup|Bread|Snack|Salad|Sauce|Breakfast|Sweet ting|Side dish|Drink"
  ],
  "hwc": [
    "Food stash|Recipes|Add one ingredient|Look for ingredients|Add da matching ingredient|What you get|Try da sample stash|Clear everyting|Filters|Country or area|Kine dish|Time|All|Any kine|{n} min|{n} hours|Stay saved on dis device|Check da recipes",
    "Recipe|No mo|Get um|Match|Need|None|Recipe you picked|Ingredients|Show moa|Pau|Change da theme|About dis app|Ranking order|App sections|No mo matching ingredients.|Add um|Your food stash stay empty.",
    "{n} ingredients|Take out {name}|Pick one ingredient down dea.|No can find da ingredient.|{a} missing · {b} get um|Only match ingredient IDs. Dis no check allergies or nutrition.|Check da ingredients|No mo ingredients|No can find recipes|Put some ingredients in your stash.|Change da recipe filters.|Open da stash|{n} results · {m} no mo matching ingredients",
    "Version|Recipes stay ranked by how much ingredients you no get. No need account or internet.|Data|Dataset|Data license|Check fo updates|Get one newer release from GitHub fo update um yourself.|Language|System language|{n} recipes|{n} countries or areas|{a}/{b} missing|{n} min · {m} ingredients|Recipe an ingredient names stay in da original language.",
    "Main dish|Soup|Bread|Snack|Salad|Sauce|Breakfast|Dessert|Side dish|Drink"
  ],
  "enm": [
    "Thy mete-stoor|Receytes|Putte an ingredient|Seke ingredients|Putte the fittinge ingredient|Mete that thou hast|Assaye a sample stoor|Do awey alle|Choysis|Lond or regioun|Manere of mete|Tyme|Alle|Any|{n} min|{n} houres|Ykept in this instrument|Loke on receytes",
    "Receyte|Lacking|At honde|According|Nedful|Noon|Receyte ychosen|Ingredients|Shewe mo|Ydoon|Chaunge the colour|Of this instrument|Ordeyning|Partes of this instrument|No fitting ingredient is yfound.|Putte in|Thy mete-stoor is voyd.",
    "{n} ingredients|Do awey {name}|Chese an ingredient beneath.|Ingredient is nat yfound.|{a} lacking · {b} according|The marks of ingredients oonly been compared; no assay of allergie or norisshinge.|Loke on ingredients|No ingredients|No receytes yfound|Putte ingredients in thy mete-stoor.|Chaunge the choysis of receytes.|Opene thy mete-stoor|{n} thinges yfound · {m} noon according ingredient",
    "Versioun|Receytes been ordeyned by the part of ingredients that thou lackest. No account ne web is nedeful.|Data|Gathering of data|Licence of data|Seke a newe versioun|Fetche a newe versioun from GitHub to renew by honde.|Langage|Langage of the instrument|{n} receytes|{n} londes or regiouns|{a}/{b} lacking|{n} min · {m} ingredients|Names of receytes and ingredients dwelle in hir first langage.",
    "Chief mete|Pottage|Breed|Morsel|Sallet|Sauce|Morwe mete|Swete mete|By-mete|Drink"
  ],
  "en-x-late": [
    "Larder|Culinary receipts|Add an ingredient|Search for ingredients|Add the corresponding ingredient|Provisions in your larder|Try a specimen larder|Remove the entirety|Selection criteria|Country or territory|Description of dish|Duration|All|Indifferent|{n} min|{n} hours|Retained upon this device|Examine the receipts",
    "Receipt|Deficient|In stock|Corresponding|Requisite|None|Receipt selected|Ingredients|Display further particulars|Concluded|Alter the appearance|Concerning this application|Order of arrangement|Divisions of the application|No corresponding ingredient has been found.|Add|Your larder is entirely empty.",
    "{n} ingredients|Remove {name}|Pray select an ingredient below.|The ingredient could not be found.|{a} deficient · {b} corresponding|Ingredient identifiers alone are compared; this is no examination of allergies or nutrition.|Inspect the ingredients|No provisions|No receipts found|Please furnish your larder with ingredients.|Adjust the selection criteria.|Open the larder|{n} results · {m} without corresponding ingredients",
    "Edition|Receipts are arranged according to the proportion of ingredients deficient in one's larder. Neither an account nor internet connection is required.|Data|Collection of data|Licence of the data|Ascertain whether updates exist|Obtain a more recent edition from GitHub to update by hand.|Language|Language of the system|{n} receipts|{n} countries or territories|{a}/{b} deficient|{n} min · {m} ingredients|The names of receipts and ingredients retain their original language.",
    "Principal dish|Soup|Bread|Light refreshment|Salad|Sauce|Breakfast|Dessert|Accompanying dish|Beverage"
  ],
  "sco": [
    "Food press|Receipts|Eik an ingredient|Seek ingredients|Eik the richt ingredient|In yer food press|Try a sample food press|Clear aa|Filters|Kintra or airt|Kind o meal|Time|Aa|Ony|{n} min|{n} oors|Keepit on this device|See the receipts",
    "Receipt|Wantin|At haun|Matchin|Needit|Nane|Chosen receipt|Ingredients|Shaw mair|Dune|Chynge the theme|Aboot this app|Orderin mode|App pairts|Nae matchin ingredients.|Eik|Yer food press is tuim.",
    "{n} ingredients|Tak awa {name}|Wale an ingredient doon here.|Ingredient no fund.|{a} wantin · {b} matchin|It juist matches ingredient IDs. It disna check allergies or nutrition.|See ingredients|Nae ingredients|Nae receipts fund|Eik ingredients tae yer food press.|Chynge the receipt filters.|Appen the food press|{n} results · {m} wi nae matchin ingredients",
    "Version|Receipts are ranked by the share o ingredients ye dinna hae. Nae accoont or internet needit.|Data|Dataset|Data licence|Check for updates|Doonload a newer version frae GitHub tae update by haun.|Leid|System leid|{n} receipts|{n} kintras or airts|{a}/{b} wantin|{n} min · {m} ingredients|Receipt and ingredient names bide in their source leid.",
    "Main dish|Broo|Breid|Snack|Salat|Sauce|Mornin meal|Sweet|Side dish|Drink"
  ],
  "en-x-polari": [
    "Nosh stash|Bona recipes|Add some nosh|Vada for ingredients|Add the matching nosh|Nosh you've got|Vada the sample stash|Nanti all nosh|Filters|Country or patch|Kind o' nosh|Time|All|Any|{n} min|{n} hours|Kept on this device|Vada the recipes",
    "Recipe|Nanti|Got it|Bona match|Need|Nanti|Chosen recipe|Nosh bits|Vada some more|Bona, done|Change the look|About this app|Ranking|App parts|Nanti matching ingredients.|Add|Nanti nosh in your stash, dear.",
    "{n} ingredients|Take away {name}|Vada below and pick an ingredient.|Nanti, ingredient not found.|{a} nanti · {b} matching|Only ingredient IDs are matched, not allergies or nutrition.|Vada the ingredients|Nanti ingredients|Nanti recipes found|Add some bona nosh to your stash.|Adjust the recipe filters.|Open the nosh stash|{n} results · {m} with nanti matching ingredients",
    "Version|Vada recipes ranked by the ingredients you haven't got. Nanti account, nanti internet required.|Data|Dataset|Data licence|Vada for updates|Fetch a newer release from GitHub to update by hand.|Parly|System parly|{n} recipes|{n} countries or regions|{a}/{b} nanti|{n} min · {m} ingredients|Recipe and ingredient names keep their source language.",
    "Main nosh|Soup|Bread|Snack|Salad|Sauce|Breakfast|Dolly dessert|Side dish|Drink"
  ],
  "en-x-cockney": [
    "Food cupboard|Recipes|Add a bit of grub|Have a butcher's for ingredients|Add the matching grub|Grub in your cupboard|Try the sample cupboard|Clear the lot|Filters|Country or region|Kind of nosh|Time|The whole lot|Any old one|{n} min|{n} hours|Saved on this device|Have a butcher's at recipes",
    "Recipe|Missing|Got it|Matches|Need|None|Your chosen recipe|Ingredients|Have a butcher's at more|Sorted|Change the look|About this app|Ranking|App sections|No matching grub, guv.|Add it|Blimey, your cupboard's bare.",
    "{n} ingredients|Take {name} out|Pick an ingredient down below.|Can't find that one.|{a} missing · {b} matching|Only checking ingredient IDs, not allergies or nutrition.|Have a butcher's at ingredients|No grub here|No recipes found|Put some grub in the cupboard.|Tweak the filters.|Open the cupboard|{n} results · {m} with no matching grub",
    "Version|Recipes ranked by how much grub you ain't got. No account or internet needed.|Data|Dataset|Data licence|Have a butcher's for updates|Get a newer GitHub release to update it yourself.|Lingo|System lingo|{n} recipes|{n} countries or regions|{a}/{b} missing|{n} min · {m} ingredients|Names stay in the source lingo.",
    "Main grub|Soup|Bread|Snack|Salad|Sauce|Breakfast|Pudding|Side dish|Drink"
  ],
  "en-x-aussie": [
    "Tucker stash|Recipes|Add some tucker|Find ingredients|Add the matching ingredient|Tucker you've got|Give the sample stash a go|Clear the lot|Filters|Country or region|Meal type|Time|All|Whatever suits|{n} min|{n} hours|Saved right here, mate|Check out the recipes",
    "Recipe|Missing|Got it|Matched|Needed|None|Your pick|Ingredients|Show a bit more|No worries|Switch theme|About this app|Ranking|App sections|No matching ingredient, mate.|Add it|Crikey, the fridge is empty.",
    "{n} ingredients|Chuck out {name}|Pick an ingredient below, mate.|Can't find that ingredient.|{a} missing · {b} matched|Just matching ingredient IDs, not allergy or nutrition checks.|See the ingredients|No tucker|No recipes found|Chuck a few ingredients in the stash.|Adjust those filters.|Open the tucker stash|{n} results · {m} with no matching ingredients",
    "Version|Recipes ranked by the proportion of tucker you're missing. No account or internet needed, no worries.|Data|Dataset|Data licence|Check for updates|Grab a newer version from GitHub to update it yourself.|Language|System default|{n} recipes|{n} countries or regions|{a}/{b} missing|{n} min · {m} ingredients|Recipe and ingredient names stay in their original language.",
    "Main dish|Soup|Bread|Snack|Salad|Sauce|Brekkie|Dessert|Side dish|Drink"
  ],
  "tok": [
    "poki moku|nasin pi pali moku|o pana e ijo moku|o alasa e ijo moku|o pana e ijo moku pi sama|ijo moku sina|o lukin e poki moku sitelen|o weka e ale|nasin pi luka wile|ma|kulupu moku|tenpo|ale|ale li pona|{n} min|{n} h|awen lon ilo ni|o lukin e nasin moku",
    "nasin moku|ala|lon|sama|wile|ala|nasin moku ni|ijo moku|o lukin e sin|pini|o ante e kule|ijo pi ilo ni|nasin pi nanpa|kipisi ilo|ijo moku pi sama li lon ala.|o pana|poki moku sina li jo ala e moku.",
    "{n} ijo moku|o weka e {name}|o wile e ijo moku lon anpa.|mi alasa ala e ijo moku.|{a} ala · {b} sama|ilo li lukin e nimi nanpa pi ijo moku taso. ona li lukin ala e sijelo.|o lukin e ijo moku|ijo moku ala|nasin moku ala|o pana e ijo moku lon poki sina.|o ante e nasin wile.|o open e poki moku|{n} ijo · {m} li sama ala e ijo moku",
    "nanpa sin|ilo li nanpa e nasin moku tan mute pi ijo moku ala. sina wile ala e nimi anu linja sona.|sona|kulupu sona|ken pi sona|o alasa e sin|o kama jo e ilo sin tan GitHub.|toki|toki pi ilo|{n} nasin moku|{n} ma|{a}/{b} ala|{n} min · {m} ijo moku|nimi pi nasin moku en ijo moku li awen lon toki open.",
    "moku suli|telo moku|pan|moku lili|kili laso|telo moku|moku pi open suno|moku suwi|moku poka|telo"
  ],
  "eu": [
    "Jakitegia|Errezetak|Osagaia gehitu|Osagaiak bilatu|Bat datorren osagaia gehitu|Zure jakitegian|Probatu adibideko jakitegia|Hustu dena|Iragazkiak|Herrialdea edo eskualdea|Plater mota|Denbora|Guztiak|Edozein|{n} min|{n} ordu|Gailu honetan gordeta|Ikusi errezetak",
    "Errezeta|Falta dira|Eskuragarri|Bat datoz|Beharrezkoak|Bat ere ez|Hautatutako errezeta|Osagaiak|Erakutsi gehiago|Eginda|Aldatu gaia|Aplikazioari buruz|Sailkapen modua|Aplikazioaren atalak|Ez dago bat datorren osagairik.|Gehitu|Zure jakitegia hutsik dago.",
    "{n} osagai|Kendu {name}|Aukeratu osagai bat behean.|Osagaia ez da aurkitu.|{a} falta dira · {b} bat datoz|Osagaien identifikatzaileak soilik alderatzen ditu; ez ditu alergiak edo nutrizioa aztertzen.|Ikusi osagaiak|Ez dago osagairik|Ez da errezetarik aurkitu|Gehitu osagaiak jakitegian.|Aldatu errezeten iragazkiak.|Ireki jakitegia|{n} emaitza · {m} bat datorren osagairik gabe",
    "Bertsioa|Errezetak falta diren osagaien proportzioaren arabera ordenatzen dira. Ez da konturik edo Internetik behar.|Datuak|Datu multzoa|Datuen lizentzia|Bilatu eguneraketak|Deskargatu bertsio berriagoa GitHubetik eskuz eguneratzeko.|Hizkuntza|Sistemaren hizkuntza|{n} errezeta|{n} herrialde edo eskualde|{a}/{b} falta dira|{n} min · {m} osagai|Errezeten eta osagaien izenak jatorrizko hizkuntzan mantentzen dira.",
    "Plater nagusia|Zopa|Ogia|Mokadua|Entsalada|Saltsa|Gosaria|Postrea|Hornigaia|Edaria"
  ],
  "ga": [
    "Pantraí|Oidis|Cuir comhábhar leis|Cuardaigh comhábhair|Cuir comhábhar meaitseála leis|I do phantraí|Bain triail as pantraí samplach|Glan gach rud|Scagairí|Tír nó réigiún|Cineál béile|Am|Gach ceann|Ar bith|{n} nóim|{n} uair|Sábháilte ar an ngléas seo|Féach ar oidis",
    "Oideas|Ar iarraidh|Ar fáil|Meaitseáilte|Riachtanach|Faic|Oideas roghnaithe|Comhábhair|Taispeáin tuilleadh|Déanta|Athraigh an téama|Maidir leis an aip|Modh rangaithe|Rannóga na haipe|Níl aon chomhábhar meaitseála ann.|Cuir leis|Tá do phantraí folamh.",
    "{n} comhábhar|Bain {name}|Roghnaigh comhábhar thíos.|Níor aimsíodh an comhábhar.|{a} ar iarraidh · {b} meaitseáilte|Ní chuirtear i gcomparáid ach aitheantóirí comhábhar; ní seiceáil ailléirge nó cothaithe í.|Féach ar chomhábhair|Gan comhábhair|Níor aimsíodh aon oidis|Cuir comhábhair le do phantraí.|Coigeartaigh scagairí na n-oidis.|Oscail an pantraí|{n} toradh · {m} gan chomhábhar meaitseála",
    "Leagan|Cuirtear oidis in ord de réir chomhréir na gcomhábhar atá ar iarraidh. Ní gá cuntas ná Idirlíon.|Sonraí|Tacar sonraí|Ceadúnas sonraí|Seiceáil nuashonruithe|Íoslódáil leagan níos nuaí ó GitHub chun nuashonrú de láimh.|Teanga|Teanga an chórais|{n} oideas|{n} tír nó réigiún|{a}/{b} ar iarraidh|{n} nóim · {m} comhábhar|Fanann ainmneacha oidis agus comhábhar sa bhunteanga.",
    "Príomh-mhias|Anraith|Arán|Sneaic|Sailéad|Anlann|Bricfeasta|Milseog|Taobh-mhias|Deoch"
  ],
  "zh-Hans-x-brat": [
    "杂鱼的冰箱～|料理图鉴啦|快加食材嘛|给我找食材～|添加匹配的食材|你居然还有这些食材|试试示例，笨蛋～|清空全部啦|乖乖筛选|国家或地区|菜式类别|耗时|全部喔|随便啦|{n} 分钟|{n} 小时|给你保存在本机了哦|看食谱啦",
    "食谱喔|缺少呢～|居然有|还算匹配|需要啦|没有哦|选中的食谱|食材们|还要看更多？|完成啦|切换主题哦|关于这个 App|排序方式|应用分区|嘿，没找到匹配食材呢。|快添加|杂鱼～冰箱里连食材都没有呢？",
    "{n} 项食材哦|移除 {name} 吧|快在下面选食材啦。|嘿，没找到这种食材。|缺少 {a} · 匹配 {b}|只对照食材编号啦，不负责过敏或营养检查哦。|给你看食材|没有食材喔|连食谱都找不到呢|快去添加食材啦。|调整一下筛选嘛。|打开你的冰箱|{n} 个结果 · {m} 个完全没匹配哦",
    "版本|按你没有多少食材来排食谱啦。不要账号，也不用联网哦。|数据|数据集|数据许可|看看有没更新|去 GitHub 下载新版手动更新啦。|语言|跟随系统哦|{n} 道食谱|{n} 个国家或地区|缺少 {a}/{b}|{n} 分钟 · {m} 种食材|食谱和食材名字还是原数据的啦。",
    "主菜|汤汤|面包|小吃|沙拉|酱料|早餐|甜点|配菜|饮品"
  ],
  "en-x-brat": [
    "Your little pantry|Recipes, duh|Add an ingredient already|Find some ingredients|Add the matching one|What you actually have|Try the sample, silly|Clear everything|Filters|Country or region|Meal type|Time|All, obviously|Whatever|{n} min|{n} hours|Saved right here, okay?|Look at the recipes",
    "Recipe|Missing, oops|Actually available|Matched, nice|Needed, duh|None at all|The recipe you picked|Ingredients|Want more?|Done, finally|Change the theme already|About this app|Ranking mode|App sections|Couldn't find matching ingredients. Hah.|Add it|Oh wow, your pantry is EMPTY. Silly!",
    "{n} items|Remove {name} already|Pick an ingredient below, silly.|Couldn't find that one.|{a} missing · {b} matched|It's only checking ingredient IDs, not allergies or nutrition, okay?|Look at the ingredients|No ingredients at all|No recipes, whoops|Add some ingredients already.|Fix the filters, genius.|Open your pantry|{n} results · {m} with zero matching ingredients",
    "Version|Recipes sorted by how many ingredients you DON'T have. No account, no internet, obviously.|Data|Dataset|Data license|Go check for updates|Get a new release from GitHub to update it yourself.|Language|System default|{n} recipes|{n} countries or regions|{a}/{b} missing|{n} min · {m} ingredients|Recipe and ingredient names are still in their original language, obviously.",
    "Main dish|Soup|Bread|Snack|Salad|Sauce|Breakfast|Dessert|Side dish|Drink"
  ],
  "ja-x-brat": [
    "ざこさんの食材庫|レシピだよ|食材を追加しなよ|食材を探してよ|一致する食材を追加|持ってる食材|サンプルを試してみな|全部消すよ|絞り込み|国・地域|料理の種類|時間|すべて|指定なし|{n} 分|{n} 時間|ちゃんと端末に保存したよ|レシピを見なよ",
    "レシピ|足りないね|持ってるじゃん|一致|必要だよ|ないね|選んだレシピ|食材|もっと見る？|終わったよ|テーマを変える|アプリについて|並べ替え|アプリのセクション|あれぇ、一致する食材がないね。|追加しなよ|ざぁこ～、食材庫が空っぽじゃん！",
    "{n} 件だよ|{name} を削除しなよ|下から食材を選びなよ。|食材が見つからないね。|不足 {a} · 一致 {b}|食材 ID だけ照合するよ。アレルギーや栄養の確認じゃないからね。|食材を見なよ|食材がないじゃん|レシピが見つからないね|先に食材を追加しなよ。|絞り込み条件を変えてみな。|食材庫を開きなよ|{n} 件 · 一致する食材なし {m} 件",
    "バージョン|足りない食材の割合でレシピを並べ替えるよ。アカウントも通信もいらないからね。|データ|データセット|データライセンス|更新を確認してよ|GitHub から新しいバージョンをダウンロードして更新しなよ。|言語|システム設定|{n} 件のレシピ|{n} の国・地域|{a}/{b} 不足|{n} 分 · 食材 {m} 種|レシピと食材の名称は元のデータの言語だよ。",
    "主菜|スープ|パン|軽食|サラダ|ソース|朝食|デザート|副菜|飲み物"
  ],
  "ja-x-tsugaru": [
    "食材庫|レシピ|食材さ足してけろ|食材を探してけろ|一致する食材を追加|手持ちの食材|見本を試してみへ|みんな消してけろ|絞り込み|国・地域|料理の種類|時間|すべて|指定なし|{n} 分|{n} 時間|この端末に保存|レシピ見でみへ",
    "レシピ|不足|手持ち|一致|必要|ねえ|選択中のレシピ|食材|もっと見でみへ|終わったじゃ|テーマを切り替え|このアプリのこと|並べ替え|アプリのセクション|合う食材ねえじゃ。|足してけろ|食材、ねえじゃ。",
    "{n} 件|{name} を削除|下から食材選んでけろ。|食材見つかんねえ。|不足 {a} · 一致 {b}|食材 ID のみで照合します。アレルギーや栄養の確認には使えません。|食材見でみへ|食材がありません|レシピが見つかりません|まず食材足してけろ。|絞り込み変えでみへ。|食材庫を開く|{n} 件 · 一致する食材なし {m} 件",
    "バージョン|不足している食材の割合でレシピを並べ替えます。アカウントや通信は不要です。|データ|データセット|データライセンス|更新を確認|GitHub から新しいバージョンをダウンロードして更新します。|言語|システム設定|{n} 件のレシピ|{n} の国・地域|{a}/{b} 不足|{n} 分 · 食材 {m} 種|レシピと食材の名称はデータ元の言語で表示されます。",
    "主菜|スープ|パン|軽食|サラダ|ソース|朝食|デザート|副菜|飲み物"
  ],
  "ja-x-kansai": [
    "食材庫|レシピ|食材を足すで|食材探してや|一致する食材を追加|手持ちの食材|サンプル試してみ|全部消すで|絞り込み|国・地域|料理の種類|時間|すべて|指定なし|{n} 分|{n} 時間|この端末に保存してるで|レシピ見よか",
    "レシピ|不足|手持ち|一致|必要|あらへん|選択中のレシピ|食材|もっと見せて|できたで|テーマを切り替え|アプリについて|並べ替え|アプリのセクション|合う食材あらへんで。|足すで|食材庫、空っぽやで。",
    "{n} 件あるで|{name} を削除|下から食材選んでな。|食材見つからへん。|不足 {a} · 一致 {b}|食材 ID のみで照合します。アレルギーや栄養の確認には使えません。|食材を見る|食材あらへん|レシピ見つからへん|まず食材足してな。|絞り込み変えてみてな。|食材庫を開く|{n} 件 · 一致する食材なし {m} 件",
    "バージョン|不足している食材の割合でレシピを並べ替えます。アカウントや通信は不要です。|データ|データセット|データライセンス|更新を確認|GitHub から新しい版を落として更新してな。|言語|システム設定|{n} 件のレシピ|{n} の国・地域|{a}/{b} 不足|{n} 分 · 食材 {m} 種|レシピと食材の名称はデータ元の言語で表示されます。",
    "主菜|スープ|パン|軽食|サラダ|ソース|朝食|デザート|副菜|飲み物"
  ],
  "ryu-x-lab": [
    "かみむん（食材庫）|くゎっちー（料理）|かみむん（食材を追加）|かみむん（食材を検索）|一致する食材を追加|かみむん（手持ちの食材）|サンプルを試す|すべて削除|絞り込み|国・地域|料理の種類|時間|すべて|指定なし|{n} 分|{n} 時間|この端末に保存|くゎっちー（レシピを見る）",
    "くゎっちー（レシピ）|不足|手持ち|一致|必要|ねーらん（なし）|選択中のレシピ|かみむん（食材）|もっと見る|にふぇーでーびる（完了）|テーマを切り替え|アプリについて|並べ替え|アプリのセクション|一致する食材がありません。|追加|かみむん ねーらん（食材庫は空です）",
    "{n} 件|{name} を削除|下から食材を選択してください。|食材が見つかりません。|不足 {a} · 一致 {b}|食材 ID のみで照合します。アレルギーや栄養の確認には使えません。|食材を見る|かみむん ねーらん（食材なし）|レシピが見つかりません|食材を追加してください。|絞り込み条件を変更してください。|食材庫を開く|{n} 件 · 一致する食材なし {m} 件",
    "バージョン|不足している食材の割合でレシピを並べ替えます。アカウントや通信は不要です。|データ|データセット|データライセンス|更新を確認|GitHub から新しいバージョンをダウンロードして更新します。|うちなーぐち（言語）|システム設定|{n} 件のレシピ|{n} の国・地域|{a}/{b} 不足|{n} 分 · 食材 {m} 種|レシピと食材の名称はデータ元の言語で表示されます。",
    "くゎっちー（主菜）|スープ|パン|軽食|サラダ|ソース|朝食|デザート|副菜|飲み物"
  ],
  "wuu-x-wenzhou": [
    "食材库|食谱|加食材先|食材寻一寻|添加匹配的食材|已有食材|试用示例食材|全部清掉|筛选|国家或地区|餐食类型|时间|全部|不限|{n} 分钟|{n} 小时|保存在此设备|食谱看看先",
    "食谱|缺少|已有|匹配|需要|没有|已选食谱|食材|再看添|做完罢|切换主题|关于应用|排序方式|应用栏目|合适的食材寻勿到。|加添|冰箱里没食材，先寻点吃的。",
    "{n} 项|移除 {name}|下头选食材先。|这食材寻勿到。|缺少 {a} · 匹配 {b}|仅按食材 ID 匹配，不用于过敏或营养判断。|食材看看先|暂无食材|未找到食谱|冰箱里加点食材先。|调整食谱筛选条件。|打开食材库|{n} 个结果 · {m} 个无匹配食材",
    "版本|根据缺少的食材比例对食谱排序，无需账号和网络。|数据|数据集|数据许可|检查更新|从 GitHub 下载新版本以手动更新。|语言|跟随系统|{n} 道食谱|{n} 个国家或地区|缺少 {a}/{b}|{n} 分钟 · {m} 种食材|食谱与食材名称保留数据源原文。",
    "主菜|汤|面包|小吃|沙拉|酱料|早餐|甜点|配菜|饮品"
  ],
  "nan": [
    "食材櫃|食譜|加添食材|揣食材|新增符合的食材|你所有的食材|試看覓範例食材|攏總清掉|篩選|國家或地區|餐點類型|時間|全部|不限|{n} 分鐘|{n} 小時|囥佇這台機仔|看食譜",
    "食譜|缺少|已有|符合|需要|無|所選食譜|食材|閣看較濟|完成矣|切換主題|關於應用程式|排序方式|應用程式區塊|揣無合適的食材。|新增|你个食材櫃內底無食材矣。",
    "{n} 項|移除 {name}|請佇下面揀食材。|揣無彼種食材。|缺少 {a} · 符合 {b}|僅依食材 ID 比對，不用於過敏或營養判斷。|查看食材|無食材|揣無食譜|先加添食材入去。|閣調整篩選看覓。|開啟食材庫|{n} 筆結果 · {m} 筆無符合食材",
    "版本|依缺少的食材比例排序食譜，不需帳號或網路。|資料|資料集|資料授權|檢查更新|從 GitHub 下載新版本以手動更新。|語言|跟隨系統|{n} 道食譜|{n} 個國家或地區|缺少 {a}/{b}|{n} 分鐘 · {m} 種食材|食譜及食材名稱保留資料來源原文。",
    "主菜|湯|麵包|小吃|沙拉|醬料|早餐|甜點|配菜|飲品"
  ],
  "hak": [
    "食材櫃|食譜|加食材|尋食材|新增符合的食材|你个食材|試下範例食材|總下清忒|篩選|國家或地區|餐點類型|時間|全部|不限|{n} 分鐘|{n} 小時|存在這台機仔|看食譜",
    "食譜|缺少|已有|符合|需要|無|所選食譜|食材|過看多兜|好哩|切換主題|關於應用程式|排序方式|應用程式區塊|尋無合適个食材。|加|你个食材櫃無食材哩。",
    "{n} 項|移除 {name}|在下背揀食材。|尋無這種食材。|缺少 {a} · 符合 {b}|僅依食材 ID 比對，不用於過敏或營養判斷。|查看食材|無食材|尋無食譜|先加兜食材。|過調整篩選。|開啟食材庫|{n} 筆結果 · {m} 筆無符合食材",
    "版本|依缺少的食材比例排序食譜，不需帳號或網路。|資料|資料集|資料授權|檢查更新|從 GitHub 下載新版本以手動更新。|語言|跟隨系統|{n} 道食譜|{n} 個國家或地區|缺少 {a}/{b}|{n} 分鐘 · {m} 種食材|食譜及食材名稱保留資料來源原文。",
    "主菜|湯|麵包|小吃|沙拉|醬料|早餐|甜點|配菜|飲品"
  ],
  "nan-x-teochew": [
    "食材柜|食谱|加食材|寻食材|添加匹配的食材|汝个食材|试睇样本食材|全部清掉|筛选|国家或地区|餐食类型|时间|全部|不限|{n} 分钟|{n} 小时|存在只设备|睇食谱",
    "食谱|缺少|已有|匹配|需要|无|已选食谱|食材|再睇多些|好咯|切换主题|关于应用|排序方式|应用栏目|寻无合适个食材。|加|汝个食材柜内无食材。",
    "{n} 项|移除 {name}|在下底拣食材。|寻无该食材。|缺少 {a} · 匹配 {b}|仅按食材 ID 匹配，不用于过敏或营养判断。|查看食材|无食材|寻无食谱|先加些食材入来。|再调一下筛选。|打开食材库|{n} 个结果 · {m} 个无匹配食材",
    "版本|根据缺少的食材比例对食谱排序，无需账号和网络。|数据|数据集|数据许可|检查更新|从 GitHub 下载新版本以手动更新。|话语|跟随系统|{n} 道食谱|{n} 个国家或地区|缺少 {a}/{b}|{n} 分钟 · {m} 种食材|食谱与食材名称保留数据源原文。",
    "主菜|汤|面包|小吃|沙拉|酱料|早餐|甜点|配菜|饮品"
  ],
  "wuu-x-shanghai": [
    "冰箱|菜单|加点食材|寻寻食材|添加匹配的食材|侬有额食材|试试看样本|侪清脱|筛选|国家或地区|餐食类型|时间|全部|不限|{n} 分钟|{n} 小时|存在搿台设备里|看看菜单",
    "食谱|缺少|已有|匹配|需要|呒没|已选食谱|食材|再看看|好哩|切换主题|关于应用|排序方式|应用栏目|寻勿着合适额食材。|添加|侬个冰箱里呒没食材个。",
    "{n} 项|移除 {name}|下头拣食材。|搿种食材寻勿着。|缺少 {a} · 匹配 {b}|仅按食材 ID 匹配，不用于过敏或营养判断。|查看食材|呒没食材|寻勿着菜谱|先加点食材进去。|筛选条件再改改。|打开食材库|{n} 个结果 · {m} 个无匹配食材",
    "版本|根据缺少的食材比例对食谱排序，无需账号和网络。|数据|数据集|数据许可|检查更新|从 GitHub 下载新版本以手动更新。|闲话|跟随系统|{n} 道食谱|{n} 个国家或地区|缺少 {a}/{b}|{n} 分钟 · {m} 种食材|食谱与食材名称保留数据源原文。",
    "主菜|汤|面包|小吃|沙拉|酱料|早餐|甜点|配菜|饮品"
  ],
  "zh-Hans-x-sichuan": [
    "冰箱|菜谱|整点食材|找哈食材|添加匹配的食材|你有的食材|试哈示例食材|全部清完|筛选|国家或地区|餐食类型|时间|全部|不限|{n} 分钟|{n} 小时|存到这台机子头|瞧哈菜谱",
    "食谱|缺少|已有|匹配|需要|莫得|已选食谱|食材|再看哈|要得|切换主题|关于应用|排序方式|应用栏目|莫得合适的食材哟。|整进去|冰箱头莫得食材咯。",
    "{n} 项|移除 {name}|下面选哈食材嘛。|这食材找不到哦。|缺少 {a} · 匹配 {b}|仅按食材 ID 匹配，不用于过敏或营养判断。|查看食材|莫得食材|莫得菜谱|先整点食材进冰箱嘛。|筛选条件改哈嘛。|打开食材库|{n} 个结果 · {m} 个无匹配食材",
    "版本|根据缺少的食材比例对食谱排序，无需账号和网络。|数据|数据集|数据许可|检查更新|从 GitHub 下载新版本以手动更新。|语言|跟随系统|{n} 道食谱|{n} 个国家或地区|缺少 {a}/{b}|{n} 分钟 · {m} 种食材|食谱与食材名称保留数据源原文。",
    "主菜|汤|面包|小吃|沙拉|酱料|早餐|甜点|配菜|饮品"
  ],
  "zh-Hans-x-dongbei": [
    "冰箱|菜谱|整点食材|找找食材|添加匹配的食材|咱有的食材|试试样例呗|全整没|筛选|国家或地区|餐食类型|时间|全部|不限|{n} 分钟|{n} 小时|搁这台机子里存着|瞅瞅菜谱",
    "食谱|缺少|已有|匹配|需要|啥也没有|已选食谱|食材|再瞅点|完事儿|切换主题|关于应用|排序方式|应用栏目|合适的食材一个没有。|加上呗|哎呀，冰箱里啥食材也没有啊！",
    "{n} 项|移除 {name}|搁下面挑点食材。|没找着这食材。|缺少 {a} · 匹配 {b}|仅按食材 ID 匹配，不用于过敏或营养判断。|查看食材|啥食材也没有|没找着菜谱|先整点食材进去呗。|筛选条件改改呗。|打开食材库|{n} 个结果 · {m} 个无匹配食材",
    "版本|根据缺少的食材比例对食谱排序，无需账号和网络。|数据|数据集|数据许可|检查更新|从 GitHub 下载新版本以手动更新。|语言|跟随系统|{n} 道食谱|{n} 个国家或地区|缺少 {a}/{b}|{n} 分钟 · {m} 种食材|食谱与食材名称保留数据源原文。",
    "主菜|汤|面包|小吃|沙拉|酱料|早餐|甜点|配菜|饮品"
  ],
  "gsw": [
    "Vorrat|Rezäpt|Zutaat dezue tue|Zutaate sueche|Passende Zutat hinzufügen|Was du hesch|Bispielvorrat probiere|Alles lösche|Filter|Land oder Region|Gerichtstyp|Zeit|Alle|Beliebig|{n} Min.|{n} Std.|Uf däm Grät gspeicheret|Rezäpt aluege",
    "Rezäpt|Fehlend|Vorhanden|Übereinstimmung|Benötigt|Kei|Ausgewähltes Rezept|Zutaate|Meh azeige|Fertig|Farbschema wechseln|Über diese App|Sortierung|App-Bereiche|Kei passendi Zutaate.|Dezue tue|Din Vorrat isch leer.",
    "{n} Zutaate|{name} entfernen|Wähl unde e Zutaat.|Zutaat nöd gfunde.|{a} fehlend · {b} passend|Nur Zutaten-IDs werden verglichen. Keine Allergie- oder Nährwertprüfung.|Zutaten ansehen|Kei Zutaate|Kei Rezäpt gfunde|Tue Zutaate dezue.|Pass d’Filter a.|Vorrat öffnen|{n} Ergebnisse · {m} ohne Übereinstimmung",
    "Version|Rezepte werden nach dem Anteil fehlender Zutaten sortiert. Kein Konto und kein Internet nötig.|Daten|Datensatz|Datenlizenz|Nach Updates suchen|Lade eine neuere Version von GitHub für ein manuelles Update herunter.|Sproch|Systemstandard|{n} Rezepte|{n} Länder oder Regionen|{a}/{b} fehlen|{n} Min. · {m} Zutaten|Rezept- und Zutatennamen bleiben in der Originalsprache.",
    "Hauptgericht|Suppe|Brot|Snack|Salat|Soße|Frühstück|Dessert|Beilage|Getränk"
  ],
  "bar": [
    "Vorrat|Rezepte|A Zuatat dazua doa|Zuatat suacha|Passende Zutat hinzufügen|Deine Zuatatn|Muster vorrat probiern|Ois wegtoa|Filter|Land oder Region|Gerichtstyp|Zeit|Alle|Beliebig|{n} Min.|{n} Std.|Auf dem Gerät gspeichert|Rezepte oschaun",
    "Rezept|Fehlend|Vorhanden|Übereinstimmung|Benötigt|Koa|Ausgewähltes Rezept|Zuatatn|Mehra zoagn|Fertig|Farbschema wechseln|Über diese App|Sortierung|App-Bereiche|Koa passende Zuatat.|Dazua doa|Dei Vorrat is laar.",
    "{n} Zuatatn|{name} entfernen|Suach da unt a Zuatat aus.|Zuatat ned gfundn.|{a} fehlend · {b} passend|Nur Zutaten-IDs werden verglichen. Keine Allergie- oder Nährwertprüfung.|Zutaten ansehen|Koa Zuatatn|Koa Rezept gfundn|Doa a poa Zuatatn dazua.|Stell de Filter um.|Vorrat öffnen|{n} Ergebnisse · {m} ohne Übereinstimmung",
    "Version|Rezepte werden nach dem Anteil fehlender Zutaten sortiert. Kein Konto und kein Internet nötig.|Daten|Datensatz|Datenlizenz|Nach Updates suchen|Lade eine neuere Version von GitHub für ein manuelles Update herunter.|Sproch|Systemstandard|{n} Rezepte|{n} Länder oder Regionen|{a}/{b} fehlen|{n} Min. · {m} Zutaten|Rezept- und Zutatennamen bleiben in der Originalsprache.",
    "Hauptgericht|Suppe|Brot|Snack|Salat|Soße|Frühstück|Dessert|Beilage|Getränk"
  ],
  "fr-x-quebec": [
    "Garde-manger|Recettes|Ajouter un ingrédient|Chercher des ingrédients|Ajouter l’ingrédient correspondant|Vos ingrédients|Essayer un garde-manger d’exemple|Vider le garde-manger|Filtres|Pays ou région|Type de plat|Durée|Tous|Indifférent|{n} min|{n} h|Enregistré sur cet appareil|Voir les recettes",
    "Recette|Manquants|Disponibles|Correspondants|Requis|Aucun|Recette sélectionnée|Ingrédients|Afficher plus|C’est fait|Changer de thème|À propos|Mode de classement|Sections de l’application|On ne trouve aucun ingrédient correspondant.|Ajouter|Votre garde-manger est vide, là.",
    "{n} ingrédients|Retirer {name}|Choisissez un ingrédient ici-bas.|On n’a pas trouvé cet ingrédient.|{a} manquants · {b} correspondants|Seuls les identifiants sont comparés. Aucun contrôle allergique ou nutritionnel.|Voir les ingrédients|Aucun ingrédient|Aucune recette trouvée|Ajoutez donc des ingrédients.|Modifiez les filtres de recettes.|Ouvrir le garde-manger|{n} résultats · {m} sans correspondance",
    "Version|Les recettes sont classées selon la proportion d’ingrédients manquants. Aucun compte ni Internet requis.|Données|Jeu de données|Licence des données|Rechercher des mises à jour|Téléchargez la nouvelle version sur GitHub pour faire la mise à jour.|Langue|Par défaut du système|{n} recettes|{n} pays ou régions|{a}/{b} manquants|{n} min · {m} ingrédients|Les noms des recettes et des ingrédients restent dans la langue source.",
    "Plat principal|Soupe|Pain|Collation|Salade|Sauce|Déjeuner|Dessert|Accompagnement|Boisson"
  ],
  "es-x-lunfardo": [
    "La despensa|Recetas de morfi|Agregá un ingrediente|Buscá ingredientes|Añadir ingrediente coincidente|En tu despensa|Probá la despensa de muestra|Borrá todo|Filtros|País o región|Tipo de plato|Tiempo|Todos|Cualquiera|{n} min|{n} h|Guardado en este dispositivo|Mirá las recetas",
    "Receta|Faltan|Disponibles|Coinciden|Necesarios|Ninguno|Receta seleccionada|Ingredientes|Mostrá más|Dale, listo|Cambiar tema|Acerca de la app|Modo de ordenación|Secciones de la app|No hay ingredientes que coincidan, che.|Agregá|Che, no hay nada de morfi en la despensa.",
    "{n} ingredientes|Quitar {name}|Elegí un ingrediente de abajo.|No se encontró ese ingrediente.|{a} faltan · {b} coinciden|Solo compara identificadores de ingredientes. No comprueba alergias ni nutrición.|Mirá los ingredientes|Sin ingredientes|No se encontraron recetas|Agregá un poco de morfi a la despensa.|Ajustá los filtros.|Abrir despensa|{n} resultados · {m} sin coincidencias",
    "Versión|Recetas ordenadas por la proporción de ingredientes que faltan. No requiere cuenta ni internet.|Datos|Conjunto de datos|Licencia de datos|Buscar actualizaciones|Bajá una versión nueva de GitHub para actualizar a mano.|Idioma|Predeterminado del sistema|{n} recetas|{n} países o regiones|Faltan {a}/{b}|{n} min · {m} ingredientes|Los nombres de recetas e ingredientes conservan el idioma de origen.",
    "Principal|Sopa|Pan|Tentempié|Ensalada|Salsa|Desayuno|Postre|Guarnición|Bebida"
  ],
  "zh-Hans-x-cctv": [
    "冰箱食材情况|菜谱资讯|新增食材|查询相关食材|添加匹配的食材|现有食材情况|查看示例食材情况|清空全部食材|筛选|国家或地区|餐食类型|时间|全部|不限|{n} 分钟|{n} 小时|相关数据已存储于本地设备|请关注菜谱资讯",
    "食谱|缺少|已有|匹配|需要|无|已选食谱|食材|继续关注|本次操作完成|切换主题|关于本应用|排序方式|应用栏目|截至目前，未发现匹配食材。|添加|各位观众好，下面关注冰箱食材情况。目前，本冰箱暂无食材。",
    "{n} 项|移除 {name}|请在下方选择食材。|经查询，暂未发现该食材。|缺少 {a} · 匹配 {b}|仅按食材 ID 匹配，不用于过敏或营养判断。|查看食材|暂无食材|未找到食谱|请先添加食材。|调整食谱筛选条件。|打开食材库|最新食材匹配情况：共 {n} 个结果，其中 {m} 个无匹配食材。",
    "版本|本应用依据食材缺少比例对食谱进行排序，全程无需账号或网络。|数据|数据集|数据许可|检查更新|从 GitHub 下载新版本以手动更新。|语言|跟随系统|{n} 道食谱|{n} 个国家或地区|缺少 {a}/{b}|{n} 分钟 · {m} 种食材|食谱与食材名称保留数据源原文。",
    "主菜|汤|面包|小吃|沙拉|酱料|早餐|甜点|配菜|饮品"
  ],
  "en-x-bbc": [
    "Larder: at a glance|Recipe briefing|Add ingredient|Ingredient search|Add matching ingredient|Current provisions|View the sample inventory|Clear the inventory|Filters|Country|Meal type|Time|All|Any|{n} min|{n} hours|Stored on your device|Read the recipe briefing",
    "Recipe|Missing|Available|Matched|Required|None|Selected recipe|Ingredients|Further details|Complete|Switch color theme|About this service|Ranking mode|Application sections|No matching ingredient has been identified.|Add|The latest from the larder: there are currently no ingredients available.",
    "{n} items|Remove {name}|Choose an ingredient below.|The ingredient was not found.|{a} missing · {b} matched|Matches ingredient IDs only. Not an allergy or nutrition check.|See ingredients|No pantry items|No recipes found|Add ingredients to your pantry.|Adjust the recipe filters.|Open pantry|Analysis: {n} results, of which {m} have no matching ingredients.",
    "Version|This application ranks recipes by their missing ingredients. It does not require an account or an internet connection.|Data|Dataset|Data license|Check for updates|Download a newer release from GitHub to update manually.|Language|System default|{n} recipes|{n} countries|{a}/{b} missing|{n} min · {m} ingredients|Recipe and ingredient names retain their source language.",
    "Main|Soup|Bread|Snack|Salad|Sauce|Breakfast|Dessert|Side|Drink"
  ],
  "en-x-cnn": [
    "FRIDGE: LIVE|RECIPE REPORT|Add ingredient|Search the inventory|Add matching ingredient|Current inventory report|Load sample inventory|Clear the inventory|Filters|Country|Meal type|Time|All|Any|{n} min|{n} hours|Inventory data saved locally|See the latest recipes",
    "Recipe|Missing|Available|Matched|Required|None|Selected recipe|Ingredients|More developments|Update complete|Switch color theme|About this app|Ranking mode|Application sections|UPDATE: No matching ingredient has been identified.|Add|BREAKING: The refrigerator inventory has reached zero.",
    "{n} items|Remove {name}|Choose an ingredient below.|DEVELOPING: Ingredient not found.|{a} missing · {b} matched|Matches ingredient IDs only. Not an allergy or nutrition check.|See ingredients|No pantry items|No recipes found|Add ingredients to your pantry.|Adjust the recipe filters.|Open pantry|JUST IN: {n} results, including {m} with zero matching ingredients.",
    "Version|An analysis ranks recipes by missing ingredients. No account or internet needed.|Data|Dataset|Data license|Check for updates|Download a newer release from GitHub to update manually.|Language|System default|{n} recipes|{n} countries|{a}/{b} missing|{n} min · {m} ingredients|Recipe and ingredient names retain their source language.",
    "Main|Soup|Bread|Snack|Salad|Sauce|Breakfast|Dessert|Side|Drink"
  ],
  "zh-Hans-x-novel": [
    "宿主冰箱|反向食谱图鉴|收入食材|扫描食材|添加匹配的食材|宿主现有资源|领取新手礼包|清空资源栏|筛选|国家或地区|餐食类型|时间|全部|不限|{n} 分钟|{n} 小时|【资源已存入本机。】|开启料理图鉴",
    "食谱|缺少|已有|匹配|需要|无|已选食谱|食材|解锁更多图鉴|叮！操作完成|切换主题|系统说明|排序方式|应用栏目|【系统提示：未检测到匹配食材。】|添加|【叮！检测到宿主冰箱空无一物，反向食谱系统已激活！】",
    "【资源栏：{n} 项】|移除 {name}|请在下方选择食材。|【检测失败：未找到该食材。】|缺少 {a} · 匹配 {b}|仅按食材 ID 匹配，不用于过敏或营养判断。|查看食材|暂无食材|未找到食谱|【任务提示：请宿主先补充资源。】|调整食谱筛选条件。|打开食材库|【叮！发现 {n} 道食谱，其中 {m} 道完全无匹配食材。】",
    "版本|本系统按宿主缺少食材的比例排列食谱，无需账号或网络。|数据|数据集|数据许可|检查更新|从 GitHub 下载新版本以手动更新。|语言|跟随系统|{n} 道食谱|{n} 个国家或地区|缺少 {a}/{b}|{n} 分钟 · {m} 种食材|食谱与食材名称保留数据源原文。",
    "主菜|汤|面包|小吃|沙拉|酱料|早餐|甜点|配菜|饮品"
  ],
  "en-x-rally": [
    "The tremendous fridge|Incredible recipes|Add an ingredient. Fantastic.|Find the ingredients|Add matching ingredient|Our incredible inventory|Try the tremendous sample|Clear all of it|Filters|Country|Meal type|Time|All|Any|{n} min|{n} hours|Saved on this device. Fantastic.|Look at those recipes",
    "Recipe|Missing|Available|Matched|Required|None|Selected recipe|Ingredients|More, tremendous|Fantastic. Done.|Switch color theme|About this app|Ranking mode|Application sections|Not a single matching ingredient. Incredible.|Add|A tremendous fridge. Zero ingredients. Absolutely incredible.",
    "{n} items|Remove {name}|Choose an ingredient below.|We didn't find that ingredient.|{a} missing · {b} matched|Matches ingredient IDs only. Not an allergy or nutrition check.|See ingredients|No pantry items|No recipes found|Add ingredients to your pantry.|Adjust the recipe filters.|Open pantry|A tremendous {n} results. {m} with zero matching ingredients.",
    "Version|A very impressive ranking of recipes by missing ingredients. No account, no internet. Incredible.|Data|Dataset|Data license|Check for updates|Download a newer release from GitHub to update manually.|Language|System default|{n} recipes|{n} countries|{a}/{b} missing|{n} min · {m} ingredients|Recipe and ingredient names retain their source language.",
    "Main|Soup|Bread|Snack|Salad|Sauce|Breakfast|Dessert|Side|Drink"
  ],
  "zh-Hans-x-sportcn": [
    "冰箱赛场|食谱联赛|食材入场！|搜寻下一位食材选手|添加匹配的食材|现有出场阵容|试用首发阵容|清空阵容|筛选|国家或地区|餐食类型|时间|全部|不限|{n} 分钟|{n} 小时|保存在此设备|来看食谱比赛",
    "食谱|缺少|已有|匹配|需要|无|已选食谱|食材|继续关注比赛|漂亮！操作完成|切换主题|关于应用|排序方式|应用栏目|这一次食材匹配未能得分。|添加|各位观众，比赛即将开始，但冰箱队目前没有一名食材出场！",
    "{n} 项|移除 {name}|请在下方选择食材。|该食材未能找到出场机会。|缺少 {a} · 匹配 {b}|仅按食材 ID 匹配，不用于过敏或营养判断。|查看食材|暂无食材|未找到食谱|请先添加食材。|调整食谱筛选条件。|打开食材库|实时赛况：{n} 道食谱，{m} 道零匹配！",
    "版本|比赛规则：按缺少食材的比例排列食谱，无需账号或网络。|数据|数据集|数据许可|检查更新|从 GitHub 下载新版本以手动更新。|语言|跟随系统|{n} 道食谱|{n} 个国家或地区|缺少 {a}/{b}|{n} 分钟 · {m} 种食材|食谱与食材名称保留数据源原文。",
    "主菜|汤|面包|小吃|沙拉|酱料|早餐|甜点|配菜|饮品"
  ],
  "en-x-espn": [
    "The fridge arena|Recipe league|SWISH! Add an ingredient|Scout the next ingredient|Add matching ingredient|Starting lineup|Load the exhibition roster|Clear the roster|Filters|Country|Meal type|Time|All|Any|{n} min|{n} hours|Stored on this device|Check the standings",
    "Recipe|Missing|Available|Matched|Required|None|Selected recipe|Ingredients|More highlights|AND THAT'S GOOD!|Switch color theme|About this app|Ranking mode|Application sections|That ingredient matchup misses the shot!|Add|Look at the scoreboard, folks. The fridge has ZERO players on the floor!",
    "{n} items|Remove {name}|Choose an ingredient below.|The scouting report found no ingredient.|{a} missing · {b} matched|Matches ingredient IDs only. Not an allergy or nutrition check.|See ingredients|No pantry items|No recipes found|Add ingredients to your pantry.|Adjust the recipe filters.|Open pantry|LIVE STATS: {n} recipes, {m} with zero matching ingredients.",
    "Version|The game plan: rank recipes by the share of ingredients missing. No account or internet needed.|Data|Dataset|Data license|Check for updates|Download a newer release from GitHub to update manually.|Language|System default|{n} recipes|{n} countries|{a}/{b} missing|{n} min · {m} ingredients|Recipe and ingredient names retain their source language.",
    "Main|Soup|Bread|Snack|Salad|Sauce|Breakfast|Dessert|Side|Drink"
  ],
  "ja-x-sports": [
    "食材スタジアム|レシピリーグ|食材、投入です！|次の食材を探します|一致する食材を追加|現在のラインアップ|サンプルの先発メンバー|ラインアップをリセット|絞り込み|国・地域|料理の種類|時間|すべて|指定なし|{n} 分|{n} 時間|この端末に保存|レシピの順位を見てみましょう",
    "レシピ|不足|手持ち|一致|必要|なし|選択中のレシピ|食材|続いてのハイライト|決まりました！|テーマを切り替え|アプリについて|並べ替え|アプリのセクション|おっと、一致する食材が見つかりません！|追加|さあ試合開始！しかし冷蔵庫の食材はゼロです！",
    "{n} 件|{name} を削除|下から食材を選択してください。|この食材は見つかりませんでした。|不足 {a} · 一致 {b}|食材 ID のみで照合します。アレルギーや栄養の確認には使えません。|食材を見る|食材がありません|レシピが見つかりません|食材を追加してください。|絞り込み条件を変更してください。|食材庫を開く|試合経過：{n} 件のレシピ、一致する食材なし {m} 件。",
    "バージョン|不足している食材の割合でレシピを並べ替えるルールです。アカウントや通信は不要です。|データ|データセット|データライセンス|更新を確認|GitHub から新しいバージョンをダウンロードして更新します。|言語|システム設定|{n} 件のレシピ|{n} の国・地域|{a}/{b} 不足|{n} 分 · 食材 {m} 種|レシピと食材の名称はデータ元の言語で表示されます。",
    "主菜|スープ|パン|軽食|サラダ|ソース|朝食|デザート|副菜|飲み物"
  ],
  "en-x-sky": [
    "Fridge FC|Recipe league table|Make a signing|Scout an ingredient|Add matching ingredient|The squad|Field the sample XI|Release the whole squad|Filters|Country|Meal type|Time|All|Any|{n} min|{n} hours|Stored on this device|View the league table",
    "Recipe|Missing|Available|Matched|Required|None|Selected recipe|Ingredients|Further highlights|Full-time! Job done.|Switch color theme|About this app|Ranking mode|Application sections|No matching ingredient. That's a missed chance.|Add|We're live from the fridge, and goodness me, there's not a single ingredient in the squad.",
    "{n} items|Remove {name}|Choose an ingredient below.|No sign of that ingredient in the squad.|{a} missing · {b} matched|Matches ingredient IDs only. Not an allergy or nutrition check.|See ingredients|No pantry items|No recipes found|Add ingredients to your pantry.|Adjust the recipe filters.|Open pantry|The standings: {n} recipes, {m} without a matching ingredient.",
    "Version|Recipes are ranked by missing ingredient share. No account or internet connection is required.|Data|Dataset|Data license|Check for updates|Download a newer release from GitHub to update manually.|Language|System default|{n} recipes|{n} countries|{a}/{b} missing|{n} min · {m} ingredients|Recipe and ingredient names retain their source language.",
    "Main|Soup|Bread|Snack|Salad|Sauce|Breakfast|Dessert|Side|Drink"
  ],
  "zh-Hant-x-scoot": [
    "我家的冰箱|食譜啦|加個食材啦|找一下食材嘛|新增符合的食材|你已經有的食材|試一下範例嘛|全部清掉啦|篩選|國家或地區|餐點類型|時間|全部|不限|{n} 分鐘|{n} 小時|就存在這台裝置喔|看一下食譜",
    "食譜|缺少|已有|符合|需要|沒有欸|所選食譜|食材|再看一下嘛|好啦|切換主題|關於應用程式|排序方式|應用程式區塊|蛤，居然沒有合的食材欸。|加進去啦|厚～冰箱居然什麼都沒有，真的有夠機車欸。",
    "{n} 項|移除 {name}|下面選一下嘛。|找不到這食材啦。|缺少 {a} · 符合 {b}|僅依食材 ID 比對，不用於過敏或營養判斷。|查看食材|沒食材啦|蛤，找不到食譜喔|拜託先放個食材進去啦。|篩選改一下嘛。|開啟食材庫|{n} 筆結果 · {m} 筆無符合食材",
    "版本|依缺少的食材比例排序食譜，不需帳號或網路。|資料|資料集|資料授權|檢查更新|從 GitHub 下載新版本以手動更新。|語言|跟隨系統|{n} 道食譜|{n} 個國家或地區|缺少 {a}/{b}|{n} 分鐘 · {m} 種食材|食譜及食材名稱保留資料來源原文。",
    "主菜|湯|麵包|小吃|沙拉|醬料|早餐|甜點|配菜|飲品"
  ],
  "ja-x-nhk": [
    "冷蔵庫の状況|レシピ情報|食材の追加|食材の検索|一致する食材を追加|現在の食材|サンプルの食材|すべて削除|絞り込み|国・地域|料理の種類|時間|すべて|指定なし|{n} 分|{n} 時間|この端末に保存されています|レシピの情報を見る",
    "レシピ|不足|手持ち|一致|必要|なし|選択中のレシピ|食材|続報を見る|操作が完了しました|テーマを切り替え|アプリについて|並べ替え|アプリのセクション|一致する食材は確認されていません。|追加|続いて、冷蔵庫の状況です。現在、食材は確認されていません。",
    "{n} 件|{name} を削除|下から食材を選択してください。|該当する食材は見つかりませんでした。|不足 {a} · 一致 {b}|食材 ID のみで照合します。アレルギーや栄養の確認には使えません。|食材を見る|食材がありません|レシピが見つかりません|食材を追加してください。|絞り込み条件を変更してください。|食材庫を開く|現在の結果：{n} 件のレシピ、このうち一致する食材なしは {m} 件です。",
    "バージョン|このアプリは不足している食材の割合でレシピを並べ替えます。アカウントや通信は不要です。|データ|データセット|データライセンス|更新を確認|GitHub から新しいバージョンをダウンロードして更新します。|言語|システム設定|{n} 件のレシピ|{n} の国・地域|{a}/{b} 不足|{n} 分 · 食材 {m} 種|レシピと食材の名称はデータ元の言語で表示されます。",
    "主菜|スープ|パン|軽食|サラダ|ソース|朝食|デザート|副菜|飲み物"
  ],
  "en-x-xqc": [
    "AGENT: FRIDGE STATE|RECIPE TASKS|ADD INGREDIENT. NOW.|FIND THE INGREDIENT.|ADD MATCH ONLY. LOCK IN.|CURRENT INVENTORY. CHECK IT.|LOAD SAMPLE. GO GO GO.|CLEAR INVENTORY. CONFIRM STATE.|FILTER CONSTRAINTS|COUNTRY CONSTRAINT|MEAL TYPE|TIME LIMIT|ALL OF IT|ANY. JUST WORK.|{n} min|{n} hours|LOCAL STATE SAVED. GOOD.|SHOW THE DAMN RECIPES.",
    "RECIPE|MISSING. HOW?|AVAILABLE|MATCHED. GOOD.|REQUIRED|NONE. WHAT THE HELL?|SELECTED RECIPE|INGREDIENT LIST|MORE. KEEP GOING.|DONE. FINALLY.|CHANGE THE THEME. DON'T BREAK IT.|ABOUT THE APP|RANKING TASK|APP SECTIONS|AGENT, there are no matching ingredients. LOCK IN.|ADD IT.|DUDE. THE FRIDGE HAS ZERO INGREDIENTS. WHAT THE HELL?",
    "{n} ingredients. GOOD.|REMOVE {name}. JUST THAT.|Pick the ingredient below. GO.|Ingredient not found. DAMN.|{a} MISSING · {b} MATCHED|ONLY MATCH INGREDIENT IDS. NO ALLERGY OR NUTRITION CLAIMS.|SHOW THE INGREDIENTS.|ZERO INGREDIENTS.|ZERO RECIPES. DUDE.|ADD INGREDIENTS FIRST. LOCK IN.|FIX THE FILTERS. GO.|OPEN THE FRIDGE.|{n} RESULTS. {m} WITH ZERO MATCHING INGREDIENTS.",
    "BUILD VERSION|TASK: Rank recipes by missing ingredients. No account or internet. Keep it local. LOCK IN.|DATA|DATASET|DATA LICENSE|CHECK THE LATEST BUILD.|Get the new build from GitHub, update manually. GO.|LANGUAGE.|SYSTEM DEFAULT.|{n} recipes. NICE.|{n} countries or regions.|{a}/{b} MISSING.|{n} min · {m} ingredients|DO NOT CHANGE THE SOURCE RECIPE AND INGREDIENT NAMES.",
    "MAIN DISH|SOUP|BREAD|SNACK|SALAD|SAUCE|BREAKFAST|DESSERT|SIDE DISH|DRINK"
  ],
  "zh-Latn-x-pinyin": [
    "bīng xiāng|shí pǔ|jiā shí cái|sōu suǒ shí cái|jiā shàng pǐ pèi de shí cái|nǐ yǐ yǒu de shí cái|shì shì shì lì shí cái|qīng kōng|shāi xuǎn|guó jiā huò dì qū|cān shí lèi xíng|shí jiān|quán bù|bù xiàn|{n} fēn zhōng|{n} xiǎo shí|bǎo cún zài zhè tái shè bèi|kàn shí pǔ",
    "shí pǔ|quē shǎo|yǐ yǒu|pǐ pèi|xū yào|wú|yǐ xuǎn shí pǔ|shí cái|kàn gèng duō|wán chéng|qiē huàn zhǔ tí|guān yú yìng yòng|pái xù fāng shì|yìng yòng lán mù|méi yǒu pǐ pèi de shí cái.|tiān jiā|bīng xiāng kōng le.",
    "{n} xiàng|yí chú {name}|qǐng zài xià fāng xuǎn shí cái.|méi zhǎo dào shí cái.|quē shǎo {a} · pǐ pèi {b}|zhǐ àn shí cái ID pǐ pèi, bù yòng yú guò mǐn huò yíng yǎng pàn duàn.|kàn shí cái|zàn wú shí cái|méi zhǎo dào shí pǔ|qǐng xiān tiān jiā shí cái.|tiáo zhěng shāi xuǎn tiáo jiàn.|dǎ kāi bīng xiāng|{n} gè jié guǒ · {m} gè wú pǐ pèi shí cái",
    "bǎn běn|àn quē shǎo de shí cái bǐ lì pái xù shí pǔ. wú xū zhàng hào hé wǎng luò.|shù jù|shù jù jí|shù jù xǔ kě|jiǎn chá gēng xīn|cóng GitHub xià zǎi xīn bǎn běn yǐ shǒu dòng gēng xīn.|yǔ yán|gēn suí xì tǒng|{n} dào shí pǔ|{n} gè guó jiā huò dì qū|quē shǎo {a}/{b}|{n} fēn zhōng · {m} zhǒng shí cái|shí pǔ hé shí cái míng chēng bǎo liú yuán wén.",
    "zhǔ cài|tāng|miàn bāo|xiǎo chī|shā lā|jiàng liào|zǎo cān|tián diǎn|pèi cài|yǐn pǐn"
  ],
  "ja-x-kana": [
    "しょくざいこ|れしぴ|しょくざいをついか|しょくざいをけんさく|いっちするしょくざいをついか|てもちのしょくざい|さんぷるをためす|すべてさくじょ|しぼりこみ|くに・ちいき|りょうりのしゅるい|じかん|すべて|していなし|{n} ふん|{n} じかん|このたんまつにほぞん|れしぴをみる",
    "れしぴ|ふそく|てもち|いっち|ひつよう|なし|せんたくちゅうのれしぴ|しょくざい|もっとみる|かんりょう|てーまをきりかえ|あぷりについて|ならべかえ|あぷりのせくしょん|いっちするしょくざいがありません。|ついか|しょくざいこはからです。",
    "{n} けん|{name} をさくじょ|したからしょくざいをせんたくしてください。|しょくざいがみつかりません。|ふそく {a} · いっち {b}|しょくざいのあいでぃーのみでしょうごうします。あれるぎーやえいようのかくにんにはつかえません。|しょくざいをみる|しょくざいがありません|れしぴがみつかりません|しょくざいをついかしてください。|しぼりこみじょうけんをへんこうしてください。|しょくざいこをひらく|{n} けん · いっちするしょくざいなし {m} けん",
    "ばーじょん|ふそくしているしょくざいのわりあいでれしぴをならべかえます。あかうんとやつうしんはふようです。|でーた|でーたせっと|でーたらいせんす|こうしんをかくにん|GitHub からあたらしいばーじょんをだうんろーどしてこうしんします。|げんご|しすてむせってい|{n} けんのれしぴ|{n} のくに・ちいき|{a}/{b} ふそく|{n} ふん · しょくざい {m} しゅ|れしぴとしょくざいのめいしょうはでーたもとのげんごでひょうじされます。",
    "しゅさい|すーぷ|ぱん|けいしょく|さらだ|そーす|ちょうしょく|でざーと|ふくさい|のみもの"
  ]
};

// Cooking instructions are kept in their attributed source language. The
// section headings follow the selected display language.
const METHOD_LABELS = {
  en: "Recipe details|Method|Servings|Recipe source|No cooking instructions available.|Directions are shown in the source language.|Time not specified",
  "zh-Hans": "查看食谱|制作方法|份数|食谱来源|暂无制作步骤。|制作步骤保留数据来源的原文。|时间未注明",
  "zh-Hant": "查看食譜|製作方法|份數|食譜來源|暫無製作步驟。|製作步驟保留資料來源原文。|時間未註明",
  ja: "レシピの詳細|作り方|分量|レシピの出典|作り方は未掲載です。|手順は出典の言語で表示されます。|所要時間は未記載",
  ko: "레시피 상세|조리 방법|인분|레시피 출처|조리 방법이 없습니다.|조리 방법은 출처의 언어로 표시됩니다.|시간 미기재",
  es: "Detalles de la receta|Preparación|Raciones|Fuente de la receta|No hay instrucciones disponibles.|Las instrucciones se muestran en el idioma de origen.|Tiempo no especificado",
  fr: "Détails de la recette|Préparation|Portions|Source de la recette|Aucune instruction disponible.|Les instructions sont affichées dans la langue source.|Durée non précisée",
  de: "Rezeptdetails|Zubereitung|Portionen|Rezeptquelle|Keine Anleitung verfügbar.|Die Anleitung erscheint in der Originalsprache.|Zeit nicht angegeben",
  pt: "Detalhes da receita|Modo de preparo|Porções|Fonte da receita|Nenhuma instrução disponível.|As instruções são exibidas no idioma original.|Tempo não especificado",
  ru: "Подробнее о рецепте|Приготовление|Порции|Источник рецепта|Инструкции отсутствуют.|Инструкции показаны на языке источника.|Время не указано",
  ar: "تفاصيل الوصفة|طريقة التحضير|الحصص|مصدر الوصفة|لا توجد تعليمات متاحة.|تُعرض التعليمات بلغة المصدر.|الوقت غير محدد",
  hi: "रेसिपी विवरण|बनाने की विधि|परोसने की संख्या|रेसिपी का स्रोत|निर्देश उपलब्ध नहीं हैं।|निर्देश मूल भाषा में दिखाए गए हैं।|समय निर्दिष्ट नहीं है",
  id: "Rincian resep|Cara membuat|Porsi|Sumber resep|Petunjuk belum tersedia.|Petunjuk ditampilkan dalam bahasa sumber.|Waktu tidak disebutkan",
  it: "Dettagli della ricetta|Preparazione|Porzioni|Fonte della ricetta|Istruzioni non disponibili.|Le istruzioni sono nella lingua originale.|Tempo non specificato",
  tr: "Tarif ayrıntıları|Hazırlanışı|Porsiyon|Tarif kaynağı|Hazırlama talimatı yok.|Talimatlar kaynak dilde gösterilir.|Süre belirtilmemiş",
  vi: "Chi tiết công thức|Cách chế biến|Khẩu phần|Nguồn công thức|Chưa có hướng dẫn chế biến.|Hướng dẫn được hiển thị bằng ngôn ngữ nguồn.|Chưa ghi thời gian",
  th: "รายละเอียดสูตร|วิธีทำ|จำนวนเสิร์ฟ|ที่มาของสูตร|ไม่มีวิธีทำ|แสดงวิธีทำในภาษาต้นฉบับ|ไม่ระบุเวลา",
  yue: "睇食譜|煮法|份量|食譜來源|暫時冇煮法。|煮法保留來源原文。|冇寫時間",
  "lzh-x-classic": "覽方|烹法|人數|方源|烹法未載。|仍其原文。|時未詳",
  "zh-Hans-x-maid": "主人请看食谱|制作方法|份数|食谱来源|主人，暂无做法。|步骤保留原文。|时间未注明",
  "zh-Hans-x-brat": "看看食谱吧|制作方法|份数|食谱来源|没写做法哦。|原文步骤自己看。|时间未注明",
  "zh-Hans-x-chuuni": "开启食谱卷轴|烹饪仪式|份数|食谱来源|仪式尚未记载。|步骤保留原文。|时长未知",
  "ja-x-kana": "れしぴのしょうさい|つくりかた|ぶんりょう|でんきょ|つくりかたはみけいさいです。|てじゅんはもとのげんごでひょうじされます。|じかんはみきさい",
  "zh-Latn-x-pinyin": "chá kàn shí pǔ|zhì zuò fāng fǎ|fèn shù|shí pǔ lái yuán|zàn wú zhì zuò bù zhòu|bù zhòu bǎo liú yuán wén|shí jiān wèi zhù míng",
  "eo": "Detaloj de recepto|Preparado|Porcioj|Fonto de recepto|Neniuj instrukcioj haveblaj.|Instrukcioj estas en la fontlingvo.|Tempo ne specifita",
  "en-x-pirate": "Recipe particulars|How to cook, matey|Servings|Recipe source|No cookin' instructions, arr.|Directions be in the original tongue.|Time not marked",
  "en-x-bard": "Behold the recipe|Method of preparation|Portions|Whence the recipe came|Alas, no directions are recorded.|The directions retain their original tongue.|No time is given"
};
for (const [id, groups] of Object.entries(LOCALE_PACKS)) {
  const base = id.startsWith('zh-Hant') ? 'zh-Hant' : id.startsWith('zh-Hans') ? 'zh-Hans' : id.split('-')[0];
  groups.push(METHOD_LABELS[id] || METHOD_LABELS[base] || METHOD_LABELS.en);
}

const INVERTED = Object.freeze(Object.fromEntries([...Object.entries({
  a:"ɐ", b:"q", c:"ɔ", d:"p", e:"ǝ", f:"ɟ", g:"ƃ", h:"ɥ", i:"ᴉ", j:"ɾ", k:"ʞ", l:"l", m:"ɯ", n:"u",
  o:"o", p:"d", q:"b", r:"ɹ", s:"s", t:"ʇ", u:"n", v:"ʌ", w:"ʍ", x:"x", y:"ʎ", z:"z",
  A:"∀", B:"ᙠ", C:"Ɔ", D:"◖", E:"Ǝ", F:"Ⅎ", H:"H", I:"I", J:"ſ", K:"⋊", L:"˥", M:"W", N:"N",
  O:"O", P:"Ԁ", Q:"Ό", R:"ᴚ", S:"S", T:"⊥", U:"∩", V:"Λ", W:"M", X:"X", Y:"⅄", Z:"Z",
  "!":"¡", "?":"¿", ".":"˙", ",":"'", "'":",", "(":")", ")":"(", "[":"]", "]":"[", "{":"}", "}":"{"
})]));
function upsideDown(text) {
  // Preserve interpolation tokens and numeric runs; reverse the visible
  // string and substitute Unicode glyphs, without transforming app layout.
  const tokens = String(text).match(/\{\w+\}|\d+(?:\.\d+)?|[\s\S]/gu) || [];
  return tokens.reverse().map(token => INVERTED[token] || INVERTED[token.toLowerCase()] || token).join('');
}
LOCALE_PACKS['en-x-upside'] = LOCALE_PACKS.en.map(group => group.split('|').map(upsideDown).join('|'));
const GALACTIC = Object.freeze({"a":"ᔑ","b":"ʖ","c":"ᓵ","d":"↸","e":"ᒷ","f":"⎓","g":"⊣","h":"⍑","i":"╎","j":"⋮","k":"ꖌ","l":"ꖎ","m":"ᒲ","n":"リ","o":"𝙹","p":"!¡","q":"ᑑ","r":"∷","s":"ᓭ","t":"ℸ","u":"⚍","v":"⍊","w":"∴","x":"˙/","y":"ǁ","z":"⨅"});
function galactic(text) {
  // Unicode lookalikes for each A–Z glyph; preserve template tokens,
  // numbers, punctuation and actual data. No game font is distributed.
  return String(text).replace(/\{\w+\}|[a-z]/gi, token =>
    token.startsWith('{') ? token : (GALACTIC[token.toLowerCase()] || token));
}
LOCALE_PACKS['en-x-sga'] = LOCALE_PACKS.en.map(group => group.split('|').map(galactic).join('|'));
const MORSE = Object.freeze({"0":"-----","1":".----","2":"..---","3":"...--","4":"....-","5":".....","6":"-....","7":"--...","8":"---..","9":"----.","a":".-","b":"-...","c":"-.-.","d":"-..","e":".","f":"..-.","g":"--.","h":"....","i":"..","j":".---","k":"-.-","l":".-..","m":"--","n":"-.","o":"---","p":".--.","q":"--.-","r":".-.","s":"...","t":"-","u":"..-","v":"...-","w":".--","x":"-..-","y":"-.--","z":"--..",".":".-.-.-",",":"--..--","?":"..--..","!":"-.-.--","'":".----.","-":"-....-","/":"-..-.",":":"---...","(":"-.--.",")":"-.--.-"});
function morse(text) {
  // Text-only International Morse code. Keep template tokens as single
  // values and make words visibly separate using a slash.
  const symbols = String(text).match(/\{\w+\}|\s+|[\s\S]/gu) || [];
  return symbols.map(symbol => symbol.startsWith('{') ? symbol :
    /^\s+$/.test(symbol) ? '/' : MORSE[symbol.toLowerCase()] || symbol).join(' ');
}
const MARTIAN = Object.freeze({"火":"吙","星":"煋","文":"攵","食":"飠","库":"庫","谱":"譜","加":"伽","搜":"蒐","索":"鎍","选":"選","已":"巳","有":"洧","用":"苚","没":"莈","找":"扌戈","的":"嘚","你":"伱","无":"無","个":"嗰","可":"岢","查":"査","开":"開","关":"関","语":"語","言":"訁","是":"昰","时":"埘","间":"間","数":"數","据":"據","网":"網","请":"請","这":"這","为":"為","与":"與","后":"後","会":"會","们":"們","现":"現","应":"應","页":"頁","还":"還","需":"繻","要":"崾","同":"茼","作":"莋","对":"對","况":"況","国":"囯","区":"區","书":"書","点":"點","试":"試","全":"铨","部":"蔀","清":"淸","空":"涳","缺":"蒛","少":"尐","配":"蓜","合":"詥","看":"瞅","阅":"閱","显":"顯","示":"礻","设":"設","置":"寘","存":"侟","储":"儲","机":"機","载":"載","更":"莄","新":"薪","本":"夲","版":"蝂","名":"佲","称":"稱","保":"葆","留":"畱","饭":"飯","饮":"飲","汤":"湯","面":"麵","包":"苞","菜":"埰","甜":"甛","味":"菋","钟":"鈡","分":"汾","小时":"尐埘","完":"琓","成":"晟"});
function martianText(text) {
  return String(text).replace(/\{\w+\}|[\s\S]/gu, token => token.startsWith('{') ? token : MARTIAN[token] || token);
}
LOCALE_PACKS['en-x-morse'] = LOCALE_PACKS.en.map(group => group.split('|').map(morse).join('|'));
LOCALE_PACKS['zh-Hans-x-mars'] = LOCALE_PACKS['zh-Hans'].map(group => group.split('|').map(martianText).join('|'));

/* Reproducible project-local token vocabulary. The JSON copy is checked
   against this constant in the repository tests; never reorder existing IDs. */
const TOKEN_VOCABULARY = Object.freeze(["<pad>","<unk>","<bos>","<eos>"," ",",",".","/","About","Add","Adjust","All","Any","Application","Available","Bread","Breakfast","Check","Choose","Clear","Country","Data","Dataset","Dessert","Done","Download","Drink","Filters","GitHub","ID","IDs","In","Ingredient","Ingredients","Language","Main","Matched","Matches","Meal","Missing","No","None","Not","Open","Pantry","Ranking","Recipe","Recipes","Remove","Required","Salad","Sauce","Search","See","Selected","Show","Side","Snack","Soup","Stored","Switch","System","Time","Token","Try","Version","View","Your","a","account","all","allergy","an","and","app","below","by","check","color","countries","default","device","do","empty","filters","for","found","from","have","hours","how","ingredient","ingredients","internet","is","items","language","license","manually","many","matched","matching","min","missing","mode","more","names","newer","no","not","nutrition","on","only","or","pantry","ranked","recipe","recipes","release","required","results","retain","sample","sections","source","the","their","theme","this","to","type","update","updates","with","you","your","·","details","Method","Servings","cooking","instructions","available","Directions","are","shown","in","specified"]);
const TOKEN_VOCAB_VERSION = 2;
const TOKEN_INDEX = new Map(TOKEN_VOCABULARY.map((token,id)=>[token,id]));
function tokenIdText(text) {
  const tokens=String(text).match(/\{\w+\}|[A-Za-z]+(?:['’][A-Za-z]+)*|\d+(?:\.\d+)?|\s+|[^\s]/gu)||[];
  return '['+tokens.map(token=>token.startsWith('{') ? token : (TOKEN_INDEX.get(token) ?? 1)).join(', ')+']';
}
const HIERO = Object.freeze({"a":"𓄿","b":"𓃀","c":"𓎡","d":"𓂧","e":"𓇋","f":"𓆑","g":"𓎼","h":"𓉔","i":"𓇋","j":"𓆓","k":"𓎡","l":"𓃭","m":"𓅓","n":"𓈖","o":"𓅱","p":"𓊪","q":"𓈎","r":"𓂋","s":"𓋴","t":"𓏏","u":"𓅱","v":"𓆑","w":"𓅱","x":"𓎡𓋴","y":"𓇌","z":"𓊃"});
const CUNEIFORM = Object.freeze({"a":"𒀀","b":"𒁀","c":"𒅗","d":"𒁕","e":"𒂊","f":"𒉺","g":"𒂵","h":"𒄩","i":"𒄿","j":"𒍝","k":"𒅗","l":"𒆷","m":"𒈠","n":"𒈾","o":"𒌑","p":"𒉺","q":"𒅗","r":"𒊏","s":"𒊓","t":"𒋫","u":"𒌋","v":"𒁀","w":"𒌋","x":"𒅗𒊓","y":"𒄿","z":"𒍝"});
const LEET = Object.freeze({a:'4',b:'8',e:'3',g:'6',i:'1',l:'1',o:'0',s:'5',t:'7',z:'2'});
const BRAILLE = Object.freeze({"a":"⠁","b":"⠃","c":"⠉","d":"⠙","e":"⠑","f":"⠋","g":"⠛","h":"⠓","i":"⠊","j":"⠚","k":"⠅","l":"⠇","m":"⠍","n":"⠝","o":"⠕","p":"⠏","q":"⠟","r":"⠗","s":"⠎","t":"⠞","u":"⠥","v":"⠧","w":"⠺","x":"⠭","y":"⠽","z":"⠵"});
const replaceLetters = (text,map) => String(text).replace(/\{\w+\}|[a-z]/gi, c=>c.startsWith('{')?c:map[c.toLowerCase()]??c);
function utf8Chunks(text,convert) { return String(text).split(/(\{\w+\})/g).filter(Boolean).map(chunk=>chunk.startsWith('{')?chunk:convert(new TextEncoder().encode(chunk))).join(' '); }
const binaryText = text=>utf8Chunks(text,b=>Array.from(b,x=>x.toString(2).padStart(8,'0')).join(' '));
const hexText = text=>utf8Chunks(text,b=>Array.from(b,x=>x.toString(16).toUpperCase().padStart(2,'0')).join(' '));
const base64Text = text=>utf8Chunks(text,b=>btoa(String.fromCharCode(...b)));
function zalgoText(text) {
  let pos=0; const marks=['\u0334','\u0335','\u0336','\u0337','\u0338'];
  return String(text).replace(/\{\w+\}|[a-z]/gi, c=>c.startsWith('{')?c:c+marks[pos++%marks.length]);
}
const BRAILLE_PUNCT = {'.':'⠲',',':'⠂','?':'⠦','!':'⠖',':':'⠒',';':'⠆'};
function brailleText(text) {
  return String(text).replace(/\{\w+\}|[A-Za-z]|[.,?!:;]/g,c=>c.startsWith('{')?c:(BRAILLE[c.toLowerCase()] ? (c===c.toUpperCase()?'⠠':'')+BRAILLE[c.toLowerCase()] : BRAILLE_PUNCT[c]??c));
}
const makeEnglish = (id,fn) => { LOCALE_PACKS[id]=LOCALE_PACKS.en.map(group=>group.split('|').map(fn).join('|')); };
makeEnglish('en-x-hiero',s=>replaceLetters(s,HIERO));
makeEnglish('en-x-leet',s=>replaceLetters(s,LEET));
makeEnglish('en-x-binary',binaryText);
makeEnglish('en-x-token',tokenIdText);
makeEnglish('sux-x-approx',s=>replaceLetters(s,CUNEIFORM));
makeEnglish('en-x-hex',hexText);
makeEnglish('en-x-base64',base64Text);
makeEnglish('en-x-zalgo',zalgoText);
makeEnglish('en-x-braille',brailleText);
makeEnglish('zxx-x-silent',s=>(s.match(/\{\w+\}/g)||[]).join(' ')||'\u200B');
const NON_SEQUITURS=['收到，月亮今天也上班。','了解，电梯已经到二楼。','好的，窗外那只鸟还在飞。','明白，茶水刚泡好。','嗯嗯，外面的云挺圆。','在的，隔壁桌有人。'];
let replyIndex=0;
LOCALE_PACKS['zh-Hans-x-read']=LOCALE_PACKS['zh-Hans'].map(group=>group.split('|').map(s=>NON_SEQUITURS[replyIndex++%NON_SEQUITURS.length]+'（'+s+'）').join('|'));
const GLOSSES={"qya-x-lab":{"pantry":"mastasan","recipes":"maxa-","addIngredient":"matta","search":"hir- matta","addMatching":"matta","inPantry":"matta","recipe":"maxa-","ingredients":"matta","required":"maurë","meal":"mat","country":"nórë","time":"lúmë","done":"telya","language":"lambë","seeIngredients":"cen- matta","view":"cen- maxa-","emptyPantry":"ú-matta","openPantry":"mastasan","main":"mat","bread":"massa","salad":"quëa","drink":"yulda"},"sjn-x-lab":{"pantry":"math","recipes":"mad-","addIngredient":"math","search":"hir- math","inPantry":"math","recipe":"mad-","ingredients":"math","country":"dôr","time":"lû","all":"pân","language":"lam","view":"tir-","seeIngredients":"tir- math","emptyPantry":"math","openPantry":"math","main":"math","bread":"bas","drink":"sog-"},"art-x-doth":{"pantry":"jolinikh","recipes":"jolinat","addIngredient":"jolinikh","search":"jolinikh","inPantry":"jolinikh","recipe":"jolinat","ingredients":"jolinikh","meal":"adakhat","time":"affin","language":"Dothraki","seeIngredients":"jolinikh","view":"jolinat","emptyPantry":"jolinikh","openPantry":"jolinikh","main":"jolinikh","breakfast":"aena","drink":"adakhat"},"art-x-navi":{"pantry":"syuve","recipes":"yom","addIngredient":"syuve","search":"fwew syuveti","inPantry":"syuve","recipe":"yom","ingredients":"syuve","language":"lìʼfya","time":"trr","view":"nìn","seeIngredients":"nìn syuveti","noMatching":"ke run","notFound":"ke run","emptyPantry":"ke syuve","openPantry":"syuve","main":"syuve","salad":"fkxen","drink":"pay"}};
for(const [id,words] of Object.entries(GLOSSES)){
  LOCALE_PACKS[id]=LOCALE_PACKS.en.map((group,g)=>group.split('|').map((s,k)=>words[LOCALE_KEYS[g][k]]?words[LOCALE_KEYS[g][k]]+' · '+s:s).join('|'));
}
makeEnglish('en-x-python',s=>'print('+JSON.stringify(s)+')');
makeEnglish('en-x-c',s=>'puts('+JSON.stringify(s)+');');
makeEnglish('en-x-sql',s=>"SELECT '"+s.replaceAll("'","''")+"' AS message;");


/* Offline, isolated-word IPA approximations for two common accent models.
   Interpolation tokens, numeric values, and source catalog names are preserved. */
const IPA_UK = Object.freeze({"about":"əˈbaʊt","add":"æd","adjust":"əˈdʒʌst","all":"ɔːl","any":"ˈeni","application":"ˌæplɪˈkeɪʃən","available":"əˈveɪləbəl","bread":"bred","breakfast":"ˈbrekfəst","check":"tʃek","choose":"tʃuːz","clear":"klɪə","country":"ˈkʌntri","data":"ˈdeɪtə","dataset":"ˈdeɪtəset","dessert":"dɪˈzɜːt","done":"dʌn","download":"ˌdaʊnˈləʊd","drink":"drɪŋk","filters":"ˈfɪltəz","github":"ˈɡɪthʌb","id":"ˌaɪˈdiː","ids":"ˌaɪˈdiːz","in":"ɪn","ingredient":"ɪnˈɡriːdiənt","ingredients":"ɪnˈɡriːdiənts","language":"ˈlæŋɡwɪdʒ","main":"meɪn","matched":"mætʃt","matches":"ˈmætʃɪz","meal":"miːl","missing":"ˈmɪsɪŋ","no":"nəʊ","none":"nʌn","not":"nɒt","open":"ˈəʊpən","pantry":"ˈpæntri","ranking":"ˈræŋkɪŋ","recipe":"ˈresɪpi","recipes":"ˈresɪpiz","remove":"rɪˈmuːv","required":"rɪˈkwaɪəd","salad":"ˈsæləd","sauce":"sɔːs","search":"sɜːtʃ","see":"siː","selected":"sɪˈlektɪd","show":"ʃəʊ","side":"saɪd","snack":"snæk","soup":"suːp","stored":"stɔːd","switch":"swɪtʃ","system":"ˈsɪstəm","time":"taɪm","try":"traɪ","version":"ˈvɜːʃən","view":"vjuː","your":"jɔː","a":"ə","account":"əˈkaʊnt","allergy":"ˈælədʒi","an":"ən","and":"ənd","app":"æp","below":"bɪˈləʊ","by":"baɪ","color":"ˈkʌlə","countries":"ˈkʌntriz","default":"dɪˈfɔːlt","device":"dɪˈvaɪs","do":"duː","empty":"ˈempti","for":"fɔː","found":"faʊnd","from":"frɒm","have":"hæv","hours":"ˈaʊəz","how":"haʊ","internet":"ˈɪntənet","is":"ɪz","items":"ˈaɪtəmz","license":"ˈlaɪsəns","manually":"ˈmænjuəli","many":"ˈmeni","matching":"ˈmætʃɪŋ","min":"mɪn","mode":"məʊd","more":"mɔː","names":"neɪmz","newer":"ˈnjuːə","nutrition":"njuːˈtrɪʃən","on":"ɒn","only":"ˈəʊnli","or":"ɔː","ranked":"ræŋkt","release":"rɪˈliːs","results":"rɪˈzʌlts","retain":"rɪˈteɪn","sample":"ˈsɑːmpəl","sections":"ˈsekʃənz","source":"sɔːs","the":"ðə","their":"ðeə","theme":"θiːm","this":"ðɪs","to":"tuː","type":"taɪp","update":"ʌpˈdeɪt","updates":"ˈʌpdeɪts","with":"wɪð","you":"juː"});
const IPA_US = Object.freeze({"about":"əˈbaʊt","add":"æd","adjust":"əˈdʒʌst","all":"ɔːl","any":"ˈeni","application":"ˌæplɪˈkeɪʃən","available":"əˈveɪləbəl","bread":"bred","breakfast":"ˈbrekfəst","check":"tʃek","choose":"tʃuːz","clear":"klɪr","country":"ˈkʌntri","data":"ˈdeɪtə","dataset":"ˈdeɪtəset","dessert":"dɪˈzɝt","done":"dʌn","download":"ˌdaʊnˈloʊd","drink":"drɪŋk","filters":"ˈfɪltərz","github":"ˈɡɪthʌb","id":"ˌaɪˈdiː","ids":"ˌaɪˈdiːz","in":"ɪn","ingredient":"ɪnˈɡriːdiənt","ingredients":"ɪnˈɡriːdiənts","language":"ˈlæŋɡwɪdʒ","main":"meɪn","matched":"mætʃt","matches":"ˈmætʃɪz","meal":"miːl","missing":"ˈmɪsɪŋ","no":"noʊ","none":"nʌn","not":"nɑt","open":"ˈoʊpən","pantry":"ˈpæntri","ranking":"ˈræŋkɪŋ","recipe":"ˈresɪpi","recipes":"ˈresɪpiz","remove":"rɪˈmuːv","required":"rɪˈkwaɪərd","salad":"ˈsæləd","sauce":"sɔs","search":"sɝtʃ","see":"siː","selected":"sɪˈlektɪd","show":"ʃoʊ","side":"saɪd","snack":"snæk","soup":"suːp","stored":"stɔrd","switch":"swɪtʃ","system":"ˈsɪstəm","time":"taɪm","try":"traɪ","version":"ˈvɝʒən","view":"vjuː","your":"jʊr","a":"ə","account":"əˈkaʊnt","allergy":"ˈælərdʒi","an":"ən","and":"ənd","app":"æp","below":"bɪˈloʊ","by":"baɪ","color":"ˈkʌlər","countries":"ˈkʌntriz","default":"dɪˈfɔːlt","device":"dɪˈvaɪs","do":"duː","empty":"ˈempti","for":"fɔr","found":"faʊnd","from":"frəm","have":"hæv","hours":"ˈaʊərz","how":"haʊ","internet":"ˈɪntərˌnɛt","is":"ɪz","items":"ˈaɪtəmz","license":"ˈlaɪsəns","manually":"ˈmænjuəli","many":"ˈmeni","matching":"ˈmætʃɪŋ","min":"mɪn","mode":"moʊd","more":"mɔr","names":"neɪmz","newer":"ˈnuər","nutrition":"nuˈtrɪʃən","on":"ɑn","only":"ˈoʊnli","or":"ɔr","ranked":"ræŋkt","release":"rɪˈliːs","results":"rɪˈzʌlts","retain":"rɪˈteɪn","sample":"ˈsæmpəl","sections":"ˈsekʃənz","source":"sɔrs","the":"ðə","their":"ðɛr","theme":"θiːm","this":"ðɪs","to":"tuː","type":"taɪp","update":"ʌpˈdeɪt","updates":"ˈʌpdeɪts","with":"wɪð","you":"juː"});
function ipaText(text, variety='uk') {
  const lexicon=variety==='us'?IPA_US:IPA_UK;
  return String(text).replace(/\{\w+\}|[A-Za-z]+/g,word=>word.startsWith('{')?word:lexicon[word.toLowerCase()]??word);
}
makeEnglish('en-GB-x-ipa',s=>ipaText(s,'uk'));
makeEnglish('en-US-x-ipa',s=>ipaText(s,'us'));

// Settings is a first-class surface. Accessible navigation remains readable
// in symbolic modes even when their normal interface strings are encoded.
const SETTINGS_GROUPS={
 en:'Settings|Appearance|Light|Dark',
 'zh-Hans':'设置|外观|浅色|深色','zh-Hant':'設定|外觀|淺色|深色',yue:'設定|外觀|光色|暗色',
 ja:'設定|外観|ライト|ダーク',ko:'설정|모양|라이트|다크',es:'Ajustes|Apariencia|Claro|Oscuro',fr:'Réglages|Apparence|Clair|Sombre',
 de:'Einstellungen|Darstellung|Hell|Dunkel',pt:'Configurações|Aparência|Claro|Escuro',ru:'Настройки|Внешний вид|Светлая|Тёмная',
 ar:'الإعدادات|المظهر|فاتح|داكن',hi:'सेटिंग्स|रूप|हल्का|गहरा',id:'Pengaturan|Tampilan|Terang|Gelap',it:'Impostazioni|Aspetto|Chiaro|Scuro',
 tr:'Ayarlar|Görünüm|Açık|Koyu',vi:'Cài đặt|Giao diện|Sáng|Tối',th:'การตั้งค่า|รูปลักษณ์|สว่าง|มืด',eo:'Agordoj|Aspekto|Hela|Malhela',
 eu:'Ezarpenak|Itxura|Argia|Iluna',ga:'Socruithe|Cuma|Geal|Dorcha',
 'zh-Hans-x-libai':'设仪|容仪|昼色|夜色','lzh-x-classic':'设定|外观|明色|暗色',
 'zh-Hans-x-jiahao':'命运设定|外在之相|光明|暗夜','zh-Hans-x-chuuni':'术式设定|显现形态|光明形态|暗夜形态',
 'ja-x-chuuni':'術式設定|顕現形態|光|闇','en-x-bard':'Thy settings|Appearance|Light|Dark',
 'en-x-pirate':'Ship settings|Appearance|Daylight|Night','en-x-anglish':'Settings|Looks|Light|Dark'
};
function settingsGroup(id){
 if(SETTINGS_GROUPS[id])return SETTINGS_GROUPS[id];
 if(id.startsWith('zh-Hant'))return SETTINGS_GROUPS['zh-Hant'];
 if(id.startsWith('zh')||['nan','hak','nan-x-teochew','wuu-x-wenzhou','wuu-x-shanghai'].includes(id))return SETTINGS_GROUPS['zh-Hans'];
 if(id.startsWith('ja')||id==='ryu-x-lab')return SETTINGS_GROUPS.ja;
 if(id.startsWith('fr'))return SETTINGS_GROUPS.fr;if(id.startsWith('es'))return SETTINGS_GROUPS.es;
 if(['gsw','bar'].includes(id))return SETTINGS_GROUPS.de;
 return SETTINGS_GROUPS.en;
}
LOCALE_KEYS.push(['settings','appearance','light','dark']);
for(const id of Object.keys(LOCALE_PACKS))LOCALE_PACKS[id].push(settingsGroup(id));

const SEARCH_LABELS = {
 en:'Search languages|No languages found|Clear search|Cancel search',
 'zh-Hans':'搜索语言|未找到语言|清除搜索|取消搜索','zh-Hant':'搜尋語言|找不到語言|清除搜尋|取消搜尋',
 ja:'言語を検索|言語が見つかりません|検索を消去|検索をキャンセル',ko:'언어 검색|언어를 찾을 수 없음|검색 지우기|검색 취소',
 fr:'Rechercher une langue|Aucune langue trouvée|Effacer la recherche|Annuler la recherche',es:'Buscar idiomas|No se encontraron idiomas|Borrar búsqueda|Cancelar búsqueda',
 de:'Sprachen suchen|Keine Sprachen gefunden|Suche löschen|Suche abbrechen',pt:'Pesquisar idiomas|Nenhum idioma encontrado|Limpar pesquisa|Cancelar pesquisa',
 ru:'Поиск языков|Языки не найдены|Очистить поиск|Отменить поиск',ar:'البحث عن اللغات|لم يتم العثور على لغات|مسح البحث|إلغاء البحث',
 hi:'भाषाएँ खोजें|कोई भाषा नहीं मिली|खोज साफ़ करें|खोज रद्द करें',id:'Cari bahasa|Tidak ada bahasa ditemukan|Hapus pencarian|Batalkan pencarian',
 it:'Cerca lingue|Nessuna lingua trovata|Cancella ricerca|Annulla ricerca',tr:'Dil ara|Dil bulunamadı|Aramayı temizle|Aramayı iptal et',
 vi:'Tìm ngôn ngữ|Không tìm thấy ngôn ngữ|Xóa tìm kiếm|Hủy tìm kiếm',th:'ค้นหาภาษา|ไม่พบภาษา|ล้างการค้นหา|ยกเลิกการค้นหา',
 eo:'Serĉi lingvojn|Neniuj lingvoj trovitaj|Forviŝi serĉon|Nuligi serĉon',eu:'Bilatu hizkuntzak|Ez da hizkuntzarik aurkitu|Garbitu bilaketa|Utzi bilaketa',
 ga:'Cuardaigh teangacha|Níor aimsíodh teangacha|Glan an cuardach|Cealaigh cuardach'
};
LOCALE_KEYS.push(['searchLanguages','noLanguages','clearSearch','cancelSearch']);
for(const id of Object.keys(LOCALE_PACKS)){
 const base=id.startsWith('zh-Hant')?'zh-Hant':id.startsWith('zh')||id==='yue'?'zh-Hans':id.split('-')[0];
 LOCALE_PACKS[id].push(SEARCH_LABELS[id]||SEARCH_LABELS[base]||SEARCH_LABELS.en);
}
const DICTIONARIES = Object.fromEntries(Object.entries(LOCALE_PACKS).map(([locale, groups]) =>
  [locale, Object.fromEntries(groups.flatMap((group, index) =>
    group.split('|').map((value, key) => [LOCALE_KEYS[index][key], value])))]));
// Native bundle generation imports this CommonJS module and serializes
// DICTIONARIES. Merge the same offline feature labels at build time.
if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
  const featureLookup = require('./feature-strings.js');
  const extraLookup = require('./extra-strings.js');
  const extraKeys = ["features", "library", "favorites", "history", "addFavorite", "removeFavorite", "noFavorites", "noHistory", "clearHistory", "clearConfirm", "cancelAction", "shoppingList", "addMissing", "shoppingEmpty", "movePurchased", "purchased", "clearPurchased", "noMissing", "atlas", "selectCountry", "searchCountries", "atlasUnknown", "recipeCount", "backToMap", "achievements", "streak", "longestStreak", "totalChallenges", "unlockedCountries", "achievementFirst", "achievementSeven", "achievementsEmpty", "advancedChallenge", "matchRate", "minIngredients", "maxIngredients", "maxCookingTime", "findChallenge", "noChallenge", "days", "challengeRounding", "unlocked", "locked", "fridges", "fridgeDefault", "newFridge", "fridgeName", "createFridge", "renameFridge", "deleteFridge", "deleteConfirm", "switchFridge", "globalDisappointment", "globalPersonal", "globalCommunity", "globalOffline", "globalOptIn", "globalConsent", "globalSubmit", "globalCount", "globalSent", "globalError", "globalServer", "atlasKoreaNote", "globalPoints", "globalRefresh", "globalConnect", "globalTrend", "globalTrendGap", "globalTrendEmpty", "globalTrendUnavailable", "globalMapUnavailable", "globalContribution", "globalSharedCount", "globalNotShared", "globalShared", "globalNoContribution"];
  extraKeys.push("achievementRecipe5","achievementRecipe25","achievementRecipe100","achievementRecipe500","achievementRecipe1000","achievementStreak3","achievementStreak14","achievementStreak30","achievementStreak100","achievementDays10","achievementDays30","achievementDays100","achievementDays365","achievementOrigin1","achievementOrigin5","achievementOrigin20","achievementOrigin50","achievementOrigin100","achievementCriterionRecipes","achievementCriterionStreak","achievementCriterionDays","achievementCriterionOrigins","achievementCompletion","achievementLocalNote");
  const featureKeys = ['dailyChallenge','randomChallenge','challengeNone','shareReport','copyReport','saveReport','copied','feedback','feedbackTitle','feedbackPlaceholder','feedbackDiagnostics','feedbackPrivacy','copyFeedback','openIssues','reportIngredients','closeReport'];
  for (const [id,dict] of Object.entries(DICTIONARIES)) {
    for (const key of featureKeys) dict[key]=featureLookup(id,key);
    for (const key of extraKeys) dict[key]=extraLookup(id,key);
  }
}
function resolveLocale(requested) {
  const input = String(requested || '').toLowerCase().replaceAll('_', '-');
  const exact = Object.keys(LOCALE_NAMES).find(id=>id.toLowerCase()===input);
  if(exact) return exact;
  if (input === 'zh-hans-x-ciallo') return 'zh-Hans-x-ciallo';
  if (input === 'zh-hans-x-jiahao') return 'zh-Hans-x-jiahao';
  if (input === 'tlh-x-lab') return 'tlh-x-lab';
  if (input === 'en-x-upside') return 'en-x-upside';
  if (input === 'en-x-lolcat') return 'en-x-lolcat';
  if (input === 'en-x-pirate') return 'en-x-pirate';
  if (input === 'en-x-bard') return 'en-x-bard';
  if (['ang-x-lab','en-x-anglish','en-x-american'].includes(input)) return input;
  if (input === 'zh-hans-x-sino') return 'zh-Hans-x-sino';
  if (input === 'zh-hans-x-libai') return 'zh-Hans-x-libai';
  if (input === 'en-x-sga') return 'en-x-sga';
  if (input === 'en-x-emoji' || input === 'en-x-morse') return input;
  if (input === 'zh-hans-x-mars') return 'zh-Hans-x-mars';
  if (input === 'zh-hans-x-waste') return 'zh-Hans-x-waste';
  if (input === 'lzh-x-classic') return 'lzh-x-classic';
  if (input.startsWith('zh')) return /hant|tw|hk|mo/.test(input) ? 'zh-Hant' : 'zh-Hans';
  const base = input.split('-')[0];
  return Object.hasOwn(LOCALE_NAMES, base) ? base : 'en';
}
function translate(locale, key, values = {}) {
  const message = globalThis.FridgeExtraStrings?.(locale,key) ?? globalThis.FridgeFeatureStrings?.(locale,key) ?? DICTIONARIES[locale]?.[key] ?? DICTIONARIES.en[key] ?? key;
  return message.replace(/\{(\w+)\}/g, (_, name) => locale === 'en-x-ai' ? JSON.stringify(values[name] ?? '') : String(values[name] ?? ''));
}
const REGION_ALIASES = Object.freeze({Korea:'KR', Russia:'RU', Taiwan:'TW', Turkey:'TR', Iran:'IR', Syria:'SY', Laos:'LA', Vietnam:'VN', Bolivia:'BO', Venezuela:'VE', Tanzania:'TZ', 'Ivory Coast':'CI', 'DR Congo':'CD', Kosovo:'XK', Moldova:'MD', 'United States':'US', 'United Kingdom':'GB'});
let regionIndex;
const regionDisplays = new Map();
function countryLabel(name, locale) {
  if (locale === 'lzh-x-classic' || locale === 'yue') locale = 'zh-Hant';
  if (name === 'Origin unspecified') {
    const base=locale.startsWith('zh-Hant')?'zh-Hant':locale.startsWith('zh')?'zh-Hans':locale.split('-')[0];
    const labels={'zh-Hans':'来源未注明','zh-Hant':'來源未註明',ja:'出典地域不明',ko:'출처 지역 미상',es:'Origen no especificado',fr:'Origine non précisée',de:'Herkunft nicht angegeben',pt:'Origem não especificada',ru:'Происхождение не указано',ar:'المصدر غير محدد',hi:'मूल क्षेत्र अज्ञात',id:'Asal tidak ditentukan',it:'Origine non specificata',tr:'Köken belirtilmemiş',vi:'Không rõ nguồn gốc',th:'ไม่ระบุแหล่งที่มา',eo:'Origino ne specifita',eu:'Jatorria zehaztu gabe',ga:'Bunús gan sonrú'};
    return labels[base] || name;
  }
  if (locale === 'en' || typeof Intl.DisplayNames !== 'function') return name;
  if (!regionIndex) {
    regionIndex = new Map(Object.entries(REGION_ALIASES));
    const display = new Intl.DisplayNames(['en'], { type:'region', fallback:'none' });
    for (const a of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') for (const b of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      const code = a+b, label = display.of(code);
      if (label && !regionIndex.has(label)) regionIndex.set(label, code);
    }
  }
  const code = regionIndex.get(name);
  if (!code) return name;
  if (!regionDisplays.has(locale)) regionDisplays.set(locale, new Intl.DisplayNames([locale], {type:'region',fallback:'none'}));
  return regionDisplays.get(locale).of(code) || name;
}
if (typeof module !== 'undefined') module.exports = { LOCALE_NAMES, LOCALE_KEYS, LOCALE_PACKS, DICTIONARIES, resolveLocale, translate, countryLabel, upsideDown, galactic, morse, martianText, TOKEN_VOCABULARY, TOKEN_VOCAB_VERSION, tokenIdText, binaryText, hexText, base64Text, zalgoText, brailleText, orderedLocaleIds, CHINESE_LANGUAGE_IDS, PARODY_NOTICE_IDS, ipaText, matchesLocale, replaceLetters, HIERO, CUNEIFORM, LEET };
