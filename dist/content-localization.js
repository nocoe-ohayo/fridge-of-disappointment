(function(root){
  'use strict';
  const i18n = typeof module === 'object' && module.exports ? require('./i18n.js') : {
    upsideDown, galactic, morse, martianText, tokenIdText, binaryText, hexText,
    base64Text, zalgoText, brailleText, ipaText, replaceLetters, HIERO, CUNEIFORM, LEET
  };
  const config = typeof module === 'object' && module.exports ? require('../data/content-locales/locales.json') : root.FR_CONTENT_LOCALES;
  const mapping = Object.freeze(config?.locales || {});
  const manifest = () => root.FR_CONTENT_MANIFEST || {schemaVersion:1,packs:{}};
  const releaseMode=()=>['production','acceptance'].includes(manifest().releasePolicy);
  const reviewed=p=>p?.metadata?.productionApproved===true&&p?.metadata?.humanReviewed===true&&p?.metadata?.reviewRequired!==true;
  const validBase = new Set(Object.values(mapping).flatMap(p => [p.base,p.stylePack].filter(Boolean)));
  const jobs = new Map();
  const planFor = locale => mapping[locale] || {base:'en',mode:'source'};
  const packFor = base => {
    const pack = root.FR_CONTENT_PACKS?.[base], index = manifest();
    return pack?.schemaVersion === 1 && pack.locale === base && pack.sourceSha256 === index.sourceSha256 &&
      pack.entries && typeof pack.entries === 'object' && (!releaseMode()||reviewed(pack)) ? pack : null;
  };
  function loadPack(base){
    if(base==='en'||!validBase.has(base)||!Object.hasOwn(manifest().packs,base)||typeof document==='undefined')return Promise.resolve(false);
    if(packFor(base))return Promise.resolve(true);
    if(jobs.has(base))return jobs.get(base);
    const job=new Promise(resolve=>{
      const script=document.createElement('script');
      script.src='content-locales/'+encodeURIComponent(base)+'.js';
      script.onload=()=>{script.remove();resolve(!!packFor(base));};
      script.onerror=()=>{script.remove();resolve(false);};
      document.head.append(script);
    });
    jobs.set(base,job);return job;
  }
  function loadLocale(locale){
    const plan=planFor(locale);
    return Promise.all([loadPack(plan.base),plan.stylePack?loadPack(plan.stylePack):Promise.resolve(false)]).then(results=>results.some(Boolean));
  }
  function adaptText(transform,text){
    switch(transform){
      case 'upside':return i18n.upsideDown(text);
      case 'sga':return i18n.galactic(text);
      case 'morse':return i18n.morse(text);
      case 'martian':return i18n.martianText(text);
      case 'token':return i18n.tokenIdText(text);
      case 'binary':return i18n.binaryText(text);
      case 'hex':return i18n.hexText(text);
      case 'base64':return i18n.base64Text(text);
      case 'zalgo':return i18n.zalgoText(text);
      case 'braille':return i18n.brailleText(text);
      case 'ipa-uk':return i18n.ipaText(text,'uk');
      case 'ipa-us':return i18n.ipaText(text,'us');
      case 'hiero':return i18n.replaceLetters(text,i18n.HIERO);
      case 'cuneiform':return i18n.replaceLetters(text,i18n.CUNEIFORM);
      case 'leet':return i18n.replaceLetters(text,i18n.LEET);
      case 'silent':return text; // Cooking directions may not vanish.
      case 'emoji':return '🍽️ '+text;
      case 'ai':return JSON.stringify(text);
      case 'python':return 'print('+JSON.stringify(text)+')';
      case 'c':return 'puts('+JSON.stringify(text)+');';
      case 'sql':return "SELECT '"+text.replaceAll("'","''")+"' AS message;";
      default:return text;
    }
  }
  function cookingWarning(locale){
    const base=planFor(locale).base;
    if(base==='zh-Hant')return '目前的語言沒有完整可讀的烹飪方法，請切換至英文後再烹飪。';
    if(base.startsWith('zh')||base==='yue')return '当前语言没有完整可读的制作方法，请切换至英文后再烹饪。';
    if(base==='ja')return '読み取れる調理手順がありません。調理前に英語へ切り替えてください。';
    return 'Complete readable cooking instructions are unavailable in this language. Switch to English before cooking.';
  }
  // Original source and base text remain immutable. Rephrase only audited
  // register-specific culinary expressions; do not run substitutions recursively.
  const escapeRegex = value => value.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&');
  const guarded = /\b(?:do not|don['’]t|never|avoid|without|no longer|not|allerg(?:y|en|ic)|raw|minimum|maximum|at least|at most)\b|不得|不要|禁止|避免|不能|不可|无需|不加|过敏|生食|务必|至少|至多|禁止|ないで|なければ|アレルギー|避け|未満|以上/iu;
  function adaptStyle(plan,text,kind){
    if(!text.trim() || guarded.test(text))return text;
    const rules=kind==='step'?plan.styleRules:plan.ingredientStyleRules;
    if(!rules?.length)return text;
    const map=new Map(rules);
    const english=plan.base==='en';
    const alternatives=[...map.keys()].sort((a,b)=>b.length-a.length).map(escapeRegex).join('|');
    const pattern=english?new RegExp('(?<![A-Za-z])(?:'+alternatives+')(?![A-Za-z])','gi'):new RegExp(alternatives,'gu');
    return text.replace(pattern,(match,offset)=>{
      const replacement=map.get(english?match.toLowerCase():match);
      if(!replacement)return match;
      const after=text.slice(offset+match.length);
      // Avoid changing appliance/proper noun labels or an action used as a noun.
      if(!english && /^(?:搅拌|攪拌|混合|加热|加熱|切碎|刻む|混ぜる)$/.test(match) && /^(?:机|機|器|物|液|装置|器具)/.test(after))return match;
      // For English single-action verbs, avoid noun uses (e.g. low heat,
      // orange peel). Apply only at the start of a clause or after a conjunction.
      if(english && kind==='step' && /^(?:add|pour|heat|chop|peel|remove|place|stir|serve)$/i.test(match)){
        if(!/(?:^|[.!?;,]\s*|\b(?:and|then|to)\s+)$/i.test(text.slice(0,offset)))return match;
      }
      return english&&/^[A-Z]/.test(match)&&/^[a-z]/.test(replacement)
        ?replacement[0].toUpperCase()+replacement.slice(1):replacement;
    });
  }
  // Every rendered string carries its immutable source and status. Exact key lookup
  // avoids treating attacker-controlled source strings as prototype properties.
  function localize(text,locale,kind='name',options={}){
    const original=String(text ?? ''), plan=planFor(locale);
    const pack=options.pack || packFor(plan.base);
    const entry=plan.base==='en'||!pack?.entries||!Object.hasOwn(pack.entries,original)?null:pack.entries[original];
    const authoredPack=plan.mode==='style'&&plan.stylePack?(options.stylePack||packFor(plan.stylePack)):null;
    const authoredEntry=authoredPack?.entries&&Object.hasOwn(authoredPack.entries,original)?authoredPack.entries[original]:null;
    const authored=typeof authoredEntry==='string'&&!!authoredEntry.trim();
    const translated=authored||typeof entry==='string' && !!entry.trim();
    const baseText=typeof entry==='string'&&entry.trim()?entry:(options.alias || original);
    let display=baseText;
    const fallback=plan.base!=='en'&&!translated&&!options.alias;
    const blocked=kind==='step'&&(['symbolic','unsupported'].includes(plan.mode)||(plan.mode==='style'&&fallback)
      ||(releaseMode()&&((plan.base!=='en'&&!translated)||(plan.mode==='style'&&!authored))));
    if(blocked)display=cookingWarning(locale);
    else if(kind==='name'&&plan.mode==='symbolic') display=adaptText(plan.transform,baseText);
    else if(plan.mode==='style')display=authored?authoredEntry:releaseMode()?baseText:adaptStyle(plan,baseText,kind);
    if(options.kun&&locale==='zh-Hans'&&kind==='name')display=display.replaceAll('鸡','坤');
    return {original,baseText,display,mode:plan.mode,translated,fallback,blocked,authored};
  }
  function status(locale){
    const plan=planFor(locale), pack=packFor(plan.base), has=plan.base==='en'||!!pack;
    const zh=locale.startsWith('zh')||locale==='yue';
    if(plan.mode==='source')return '';
    if(plan.mode==='unsupported')return zh?'此语言暂无食谱翻译，显示源文。':'Recipe translation is unavailable in this language. Source text is shown.';
    if(plan.mode==='approximate')return zh?'食谱内容使用近似语言或原文，并非该语言的专业翻译。':'Recipe content uses an approximate base language or source text, not a verified translation.';
    if(plan.mode==='symbolic')return cookingWarning(locale);
    if(plan.mode==='style'){
      const n=plan.stylePack?manifest().packs?.[plan.stylePack]?.entries||0:0;
      if(plan.base==='zh-Hans')return `独立风格重写 ${n}/54816 条，其余为临时语气改写；尚未经人工复核，烹饪前请核对原食谱。`;
      if(plan.base==='zh-Hant')return `獨立風格重寫 ${n}/54816 條，其餘暫用語氣改寫；未經人工複核，烹飪前請核對原食譜。`;
      if(plan.base.startsWith('zh'))return '实验性语气改写，食材与用量保持不变；译文未经人工复核，烹饪前请核对原食谱。';
      if(plan.base==='ja')return `独立した文体原稿 ${n}/54816 件。その他は暫定的な文体変換です。調理前に原文を確認してください。`;
      return `Independently authored style: ${n}/54816 strings. Remaining content uses provisional phrasing adaptation. Not human-reviewed; check original recipe before cooking.`;
    }
    if(!has)return zh?'食谱语言包未加载或不完整，未翻译内容显示原文。':'Recipe translation pack unavailable or loading; untranslated content stays in its source language.';
    const total=pack?.metadata?.expectedEntries, done=Object.keys(pack?.entries||{}).length;
    if(Number.isSafeInteger(total)&&total>done) return zh?`部分食谱内容已译（${done}/${total} 条）；未翻译内容保留原文。烹饪请核对源文。`:`Partially translated catalog (${done}/${total} strings). Untranslated content remains original; check the source before cooking.`;
    return zh?'食谱为离线机器翻译；未翻译内容保留原文，烹饪请核对源文。':'Offline machine translation. Untranslated content remains in the source language; check original directions before cooking.';
  }
  function searchKey(value){
    return String(value??'').normalize('NFKC').trim().toLocaleLowerCase().replace(/\s+/g,' ');
  }
  function exactLocalized(items,query,nameFor,sourceExact){
    if(!searchKey(query))return null;
    const source=sourceExact(query);
    if(source)return source;
    const key=searchKey(query);
    const found=items.filter(item=>nameFor(item).some(name=>searchKey(name)===key));
    return found.length===1?found[0].id:null;
  }
  function searchLocalized(items,query,limit,nameFor,sourceSearch){
    const key=searchKey(query);
    if(!key)return sourceSearch(query,limit);
    const hits=items.map(item=>({item,score:Math.max(0,...nameFor(item).map(name=>{
      const s=searchKey(name);return s===key?4:s.startsWith(key)?3:s.includes(key)?1:0;
    }))})).filter(hit=>hit.score>0).sort((a,b)=>b.score-a.score||b.item.count-a.item.count||a.item.id.localeCompare(b.item.id));
    const source=sourceSearch(query,limit);
    return [...new Map([...source.filter(item=>item.id===query),...hits.map(h=>h.item),...source].map(item=>[item.id,item])).values()].slice(0,limit);
  }
  const api={mapping,planFor,packFor,loadLocale,adaptText,adaptStyle,cookingWarning,localize,status,exactLocalized,searchLocalized};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.FridgeContent=api;
})(globalThis);
