(function(root){
  'use strict';
  const i18n = typeof module === 'object' && module.exports ? require('./i18n.js') : {
    upsideDown, galactic, morse, martianText, tokenIdText, binaryText, hexText,
    base64Text, zalgoText, brailleText, ipaText, replaceLetters, HIERO, CUNEIFORM, LEET
  };
  const config = typeof module === 'object' && module.exports ? require('../data/content-locales/locales.json') : root.FR_CONTENT_LOCALES;
  const mapping = Object.freeze(config?.locales || {});
  const manifest = () => root.FR_CONTENT_MANIFEST || {schemaVersion:1,packs:{}};
  const validBase = new Set(Object.values(mapping).map(p => p.base));
  const jobs = new Map();
  const planFor = locale => mapping[locale] || {base:'en',mode:'source'};
  const packFor = base => {
    const pack = root.FR_CONTENT_PACKS?.[base], index = manifest();
    return pack?.schemaVersion === 1 && pack.locale === base && pack.sourceSha256 === index.sourceSha256 &&
      pack.entries && typeof pack.entries === 'object' ? pack : null;
  };
  function loadLocale(locale){
    const base=planFor(locale).base;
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
  // Every rendered string carries its immutable source and status. Exact key lookup
  // avoids treating attacker-controlled source strings as prototype properties.
  function localize(text,locale,kind='name',options={}){
    const original=String(text ?? ''), plan=planFor(locale);
    const pack=options.pack || packFor(plan.base);
    const entry=plan.base==='en'||!pack?.entries||!Object.hasOwn(pack.entries,original)?null:pack.entries[original];
    const translated=typeof entry==='string' && !!entry.trim();
    const baseText=translated?entry:(options.alias || original);
    let display=baseText;
    if(kind!=='measurement'&& plan.mode==='symbolic') display=adaptText(plan.transform,baseText);
    if(kind==='name'&&plan.mode==='style'&&plan.suffix)display+=plan.suffix;
    if(options.kun&&locale==='zh-Hans'&&kind==='name')display=display.replaceAll('鸡','坤');
    const fallback=plan.base!=='en'&&!translated&&!options.alias;
    return {original,baseText,display,mode:plan.mode,translated,fallback};
  }
  function status(locale){
    const plan=planFor(locale), pack=packFor(plan.base), has=plan.base==='en'||!!pack;
    const zh=locale.startsWith('zh')||locale==='yue';
    if(plan.mode==='source')return '';
    if(plan.mode==='unsupported')return zh?'此语言暂无食谱翻译，显示源文。':'Recipe translation is unavailable in this language. Source text is shown.';
    if(plan.mode==='approximate')return zh?'食谱内容使用近似语言或原文，并非该语言的专业翻译。':'Recipe content uses an approximate base language or source text, not a verified translation.';
    if(plan.mode==='symbolic')return zh?'文字编码/彩蛋显示，非真正翻译；烹饪请核对源文。':'Experimental script or encoding, not a translation; use the readable source when cooking.';
    if(plan.mode==='style')return zh?'语言彩蛋仅修饰显示名称。步骤使用基础语言或原文，请核对原文。':'Stylistic names only; cooking directions use the base language or source. Compare the readable original.';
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
  const api={mapping,planFor,packFor,loadLocale,adaptText,localize,status,exactLocalized,searchLocalized};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.FridgeContent=api;
})(globalThis);
