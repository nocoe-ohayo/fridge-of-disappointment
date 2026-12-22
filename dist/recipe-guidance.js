(function(root){
  'use strict';
  const FOOD_TEMP = 'https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures';
  const FOOD_HANDLING = 'https://www.foodsafety.gov/keep-food-safe/4-steps-to-food-safety';
  const FOOD_ALLERGY = 'https://www.fda.gov/food/buy-store-serve-safe-food/food-allergies-what-you-need-know';
  const SOURCES = Object.freeze([FOOD_TEMP,FOOD_HANDLING,FOOD_ALLERGY]);
  const VIDEOS = Object.freeze({
    'spaghetti-carbonara': { title:'Gennaro Contaldo — Italian Spaghetti Carbonara', id:'BmnoGc1fxew' },
    'laksa-singapore': { title:"Spice N’ Pans — Katong Laksa-inspired recipe", id:'aUFZq15uZj0' },
    'bigos': { title:"Food Wishes — Bigos (Polish Hunter’s Stew)", id:'Oqg_cO4s8ik' }
  });
  const cleanName = value => Array.from(String(value ?? '').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim()).slice(0,130).join('');
  function videoLinks(recipe, chineseName) {
    const name = cleanName(recipe.name);
    const query=encodeURIComponent(name+' recipe cooking tutorial');
    const zh=encodeURIComponent(cleanName(chineseName || name)+' 做法');
    return [
      {name:'YouTube',icon:'youtube', url:'https://www.youtube.com/results?search_query='+query},
      {name:'TikTok',icon:'tiktok',url:'https://www.tiktok.com/search?q='+query},
      {name:'抖音',icon:'douyin',url:'https://www.douyin.com/search/'+zh+'?type=video'},
      {name:'blibli',icon:'bilibili',url:'https://search.bilibili.com/all?keyword='+zh},
      {name:'Google',icon:'google',url:'https://www.google.com/search?tbm=vid&q='+query}
    ];
  }
  function curatedVideo(recipe){
    const video=VIDEOS[recipe.id];
    return video ? {name:video.title,url:'https://www.youtube.com/watch?v='+video.id}:null;
  }
  // Only explicit user-initiated searches, exact video watch links or listed
  // government guidance are permitted to leave the offline renderer.
  function externalGuidanceAllowed(raw) {
    try {
      const u=new URL(raw);
      if(u.protocol!=='https:' || u.username || u.password || u.port || u.hash) return false;
      if(SOURCES.includes(u.href)) return true;
      const keys=[...u.searchParams.keys()];
      const hasOnly = (...names)=>keys.length===names.length && names.every(n=>keys.filter(k=>k===n).length===1);
      const query = name=>{const v=u.searchParams.get(name);return v && v.length<=350;};
      if(u.hostname==='www.youtube.com' && u.pathname==='/results') return hasOnly('search_query') && Boolean(query('search_query'));
      if(u.hostname==='www.youtube.com' && u.pathname==='/watch') return hasOnly('v') && Object.values(VIDEOS).some(v=>v.id===u.searchParams.get('v'));
      if(u.hostname==='www.tiktok.com' && u.pathname==='/search')return hasOnly('q')&&Boolean(query('q'));
      if(u.hostname==='www.douyin.com' && /^\/search\/[^/]+$/.test(u.pathname))return hasOnly('type')&&u.searchParams.get('type')==='video'&&u.pathname.length<=3000;
      if(u.hostname==='search.bilibili.com' && u.pathname==='/all')return hasOnly('keyword')&&Boolean(query('keyword'));
      if(u.hostname==='www.google.com' && u.pathname==='/search')return hasOnly('tbm','q')&&u.searchParams.get('tbm')==='vid'&&Boolean(query('q'));
      return false;
    } catch {return false;}
  }
  const patterns={
    milk: /\b(milk|cheese|butter|cream|yogurt|yoghurt|whey|casein|ghee|kefir|paneer|curd|parmesan|pecorino|mozzarella|cheddar)\b/,
    egg: /\b(eggs?|yolks?|albumen|mayonnaise)\b/,
    fish: /\b(fish|salmon|tuna|cod|anchov(?:y|ies)|trout|sardines?|haddock|tilapia|mackerel|herring|pollock|bonito|halibut)\b/,
    shellfish: /\b(shrimp|prawns?|crab|lobster|crayfish|crawfish|langoustine|krill)\b/,
    treeNuts: /\b(almonds?|walnuts?|cashews?|pecans?|pistachios?|hazelnuts?|macadamias?|brazil nuts?|pine nuts?)\b/,
    peanuts: /\b(peanuts?|groundnuts?)\b/,
    wheat: /\b(wheat|all purpose flour|plain flour|bread flour|semolina|bulgur|couscous|spaghetti|fettuccine|pasta|bread|breadcrumbs)\b/,
    soy: /\b(soy|soya|soybeans?|tofu|tempeh|edamame|miso|beancurd)\b/,
    sesame: /\b(sesame|tahini|tahina)\b/,
    poultry: /\b(chicken|turkey|duck|goose|poultry|quail)\b/,
    ground: /\b(ground|minced)\s+(beef|pork|lamb|veal|meat)\b|\b(sausage|hamburger)\b/,
    wholeMeat: /\b(beef|pork|veal|lamb|steak|chop)\b/,
    molluscs: /\b(clams?|mussels?|cockles?|oysters?|scallops?|squid|octopus)\b/
  };
  const normalizedIngredient=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  function foodFlags(recipe){
    const names=(recipe.measurements || recipe.ingredients || []).flatMap(x=>[x.id,x.name]).map(normalizedIngredient);
    const has=key=>names.some(name=>patterns[key].test(name));
    const allergens=Object.keys(patterns).slice(0,9).filter(has);
    // Coconut milk, plant butter and similar terms may cause false positives:
    // every match is explicitly a possible ingredient risk, never a safety score.
    return {allergens, poultry:has('poultry'), ground:has('ground'),wholeMeat:has('wholeMeat'),fish:has('fish'),shellfish:has('shellfish')||has('molluscs'),egg:has('egg')};
  }
  const TEXT = {
    en: {
      video:'Cooking videos', videoNote:'Opens an external search; internet access is required. Videos may use different ingredients or methods.',
      safety:'Food safety', contains:'Possible allergens in listed ingredients:', notDetected:'No listed major allergen was identified by the keyword check.',
      limit:'This is an incomplete ingredient-name check, not an allergy assessment. Read package labels, check substitutions and avoid cross-contact. Other allergens may be present.',
      general:'Wash hands and utensils; keep raw animal foods apart from ready-to-eat foods. Refrigerate perishables promptly within 2 hours (1 hour above 32°C); keep the fridge at 4°C or colder.',
      poultry:'Poultry: use a thermometer and cook to at least 74°C (165°F).',
      ground:'Ground beef, pork, lamb or veal: at least 71°C (160°F). Ground poultry: 74°C (165°F).',
      wholeMeat:'Whole cuts of beef, pork, lamb or veal: at least 63°C (145°F), then rest 3 minutes.',
      fish:'Finfish: at least 63°C (145°F). Shellfish: check the official seafood guidance for the specific type.',
      shellfish:'Seafood: use the official temperature and doneness chart for the particular seafood; higher-risk people should avoid raw or undercooked seafood.',
      egg:'Egg dishes: at least 71°C (160°F). Use pasteurized eggs if a recipe calls for raw or undercooked egg.',
      source:'Official guidance (U.S.)', guideNames:['Cooking temperatures','Safe food handling','Food allergies'],
      allergenNames:{milk:'Milk',egg:'Eggs',fish:'Fish',shellfish:'Crustacean shellfish',treeNuts:'Tree nuts',peanuts:'Peanuts',wheat:'Wheat',soy:'Soy',sesame:'Sesame'}
    },
    zh: {
      video:'制作视频', videoNote:'打开外部平台搜索，需要联网。视频中的食材和做法可能与本食谱不同。',
      safety:'食品安全', contains:'食材中可能涉及的过敏原：', notDetected:'关键词检查未识别到列出的主要过敏原。',
      limit:'仅根据食材名称进行不完整的筛查，不能代替过敏评估。请检查产品标签和替换食材，并防止交叉接触；仍可能存在其他过敏原。',
      general:'清洁双手和厨具，生肉、生蛋和海鲜与即食食品分开。易腐食品应在2小时内冷藏（高于32°C时为1小时），冰箱保持4°C或以下。',
      poultry:'禽肉：用食物温度计确认中心温度至少74°C。',
      ground:'牛、猪、羊及小牛绞肉至少71°C；绞禽肉至少74°C。',
      wholeMeat:'整块牛、猪、羊及小牛肉至少63°C，并静置3分钟。',
      fish:'有鳍鱼类至少63°C；贝类等海鲜请按具体品种查询官方熟度指南。',
      shellfish:'海鲜应按官方温度和熟度表处理；较高风险人群应避免生食或未熟透的海鲜。',
      egg:'蛋类菜肴至少71°C；如需生蛋或未完全煮熟的蛋，使用经巴氏杀菌的蛋。',
      source:'官方指南（美国）', guideNames:['最低烹饪温度','安全处理和保存','食物过敏'],
      allergenNames:{milk:'奶类',egg:'蛋类',fish:'鱼类',shellfish:'甲壳类',treeNuts:'树坚果',peanuts:'花生',wheat:'小麦',soy:'大豆',sesame:'芝麻'}
    }
  };
  function guidanceFor(recipe, locale='en', chineseName) {
    const flags=foodFlags(recipe), lang=String(locale).startsWith('zh')?'zh':'en', t=TEXT[lang];
    const alerts=['poultry','ground','wholeMeat','fish','shellfish','egg'].filter(k=>flags[k]).map(k=>t[k]);
    return {videoTitle:t.video, videoNote:t.videoNote, videoLinks:videoLinks(recipe,chineseName), curated:curatedVideo(recipe),
      safetyTitle:t.safety, allergyText:flags.allergens.length?t.contains+' '+flags.allergens.map(k=>t.allergenNames[k]).join(lang==='zh'?'、':', '):t.notDetected,
      safetyNotes:[t.limit,t.general,...alerts], sourceTitle:t.source, sources:SOURCES.map((url,i)=>({name:t.guideNames[i],url}))};
  }
  const api={videoLinks,curatedVideo,foodFlags,guidanceFor,externalGuidanceAllowed,SOURCES};
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.FridgeGuidance=api;
})(globalThis);
