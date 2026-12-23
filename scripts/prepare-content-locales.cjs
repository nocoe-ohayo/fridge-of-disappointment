'use strict';
// The offline display layer never changes source recipes, ingredient IDs or ranking.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const zlib=require('node:zlib');
const root=path.resolve(__dirname,'..');
const h=buffer=>crypto.createHash('sha256').update(buffer).digest('hex');
const write=(file,value)=>fs.writeFileSync(file,JSON.stringify(value)+'\n');
const asJS=(globalName,value)=>'globalThis.'+globalName+' = '+JSON.stringify(value)+';\n';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const safeLocale=/^[A-Za-z][A-Za-z0-9-]{0,48}$/;
const reviewApproved=metadata=>metadata?.productionApproved===true&&metadata?.humanReviewed===true&&metadata?.reviewRequired!==true;
function inspectReleaseCoverage(config,packs,sourceSize){
  const missing=new Set(),incomplete=new Set();
  for(const plan of Object.values(config.locales)){
    for(const id of [plan.base,plan.stylePack].filter(id=>id&&id!=='en')){
      if(!own(packs,id))missing.add(id);
      else if(packs[id].entries!==sourceSize||!reviewApproved(packs[id].metadata))incomplete.add(id);
    }
  }
  return {missing:[...missing].sort(),incomplete:[...incomplete].sort()};
}

function sourceTexts(data){
  const out=new Set();
  const add=v=>{if(typeof v==='string'&&v.trim())out.add(v);};
  for(const x of data.catalog||[]) add(x.name);
  for(const r of data.recipes||[]){
    add(r.name);add(r.servings);
    for(const x of [...(r.ingredients||[]),...(r.measurements||[])]){
      add(x.name);add(x.note);add(x.unit);add(x.raw);
      add(x.raw||[x.quantity,x.unit,x.note].filter(v=>v!=null&&v!=='').join(' '));
    }
    for(const s of r.steps||[])add(typeof s==='string'?s:s.text);
  }
  return out;
}

function prepareContentLocales(){
  const sourceFile=path.join(root,'dist','data.js');
  const source=fs.readFileSync(sourceFile);
  const sourceSha256=h(source);
  const data=JSON.parse(source.toString('utf8').replace(/^globalThis\.FR_DATA\s*=\s*/,'').replace(/;\s*$/,''));
  const sourceSet=sourceTexts(data);
  const input=path.join(root,'data','content-locales');
  const web=path.join(root,'dist','content-locales');
  const native=path.join(root,'ios','Generated','content-locales');
  const config=JSON.parse(fs.readFileSync(path.join(input,'locales.json'),'utf8'));
  const {LOCALE_NAMES}=require(path.join(root,'dist','i18n.js'));
  if(config.schemaVersion!==1||!config.locales||Object.keys(config.locales).length!==Object.keys(LOCALE_NAMES).length)throw new Error('Content locale mapping must cover every UI locale');
  const allowedModes=new Set(['source','translation','style','approximate','symbolic','unsupported']);
  const allowedBases=new Set(['en']);
  for(const id of Object.keys(LOCALE_NAMES)){
    if(!own(config.locales,id))throw new Error('Missing content locale: '+id);
    const p=config.locales[id];
    if(!p||typeof p.base!=='string'||!safeLocale.test(p.base)||!allowedModes.has(p.mode))throw new Error('Invalid content locale plan: '+id);
    allowedBases.add(p.base);
    if(p.stylePack!=null){
      if(p.mode!=='style'||typeof p.stylePack!=='string'||!safeLocale.test(p.stylePack))throw Error('Invalid style pack for '+id);
      allowedBases.add(p.stylePack);
    }
  }
  // Only these generated subdirectories are replaced; the input packs are untouched.
  for(const dir of [web,native]){fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});}
  const release=process.env.FRIDGE_RELEASE==='1';
  const omitUnreviewed=release||process.env.FRIDGE_OMIT_UNREVIEWED==='1';
  const manifest={schemaVersion:1,sourceSha256,packs:{},releasePolicy:release?'production':omitUnreviewed?'acceptance':'development'};
  const excluded=[];
  for(const file of fs.readdirSync(input).sort()){
    if(!file.endsWith('.json.gz'))continue;
    const locale=file.slice(0,-8);
    if(!safeLocale.test(locale)||!allowedBases.has(locale)||locale==='en')throw new Error('Unexpected translation pack: '+file);
    const pack=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(input,file))).toString('utf8'));
    if(pack.schemaVersion!==1||pack.locale!==locale||pack.sourceSha256!==sourceSha256||
      !pack.entries||Array.isArray(pack.entries)||typeof pack.entries!=='object'||
      !pack.metadata||typeof pack.metadata!=='object')throw Error('Invalid or stale translation pack: '+file);
    for(const [s,t] of Object.entries(pack.entries)){
      if(!sourceSet.has(s)||typeof t!=='string'||!t.trim())throw Error('Invalid translation entry in '+file+': '+s.slice(0,100));
    }
    const entries=Object.keys(pack.entries).length;
    if(omitUnreviewed&&(!reviewApproved(pack.metadata)||entries!==sourceSet.size)){
      excluded.push(locale);continue;
    }
    manifest.packs[locale]={entries,metadata:pack.metadata};
    write(path.join(native,locale+'.json'),pack);
    fs.writeFileSync(path.join(web,locale+'.js'),'(globalThis.FR_CONTENT_PACKS ||= Object.create(null))['+JSON.stringify(locale)+'] = '+JSON.stringify(pack)+';\n');
  }
  if(release){
    const {missing,incomplete}=inspectReleaseCoverage(config,manifest.packs,sourceSet.size);
    if(missing.length||incomplete.length||excluded.length)throw Error(
      'RELEASE BLOCKED: '+missing.length+' missing review-approved packs; '+incomplete.length+' incomplete; '+excluded.length+' withheld. '+
      'Do not publish unreviewed recipe content. Missing: '+missing.join(', ')+'; incomplete: '+incomplete.join(', '));
  }
  fs.writeFileSync(path.join(web,'manifest.js'),asJS('FR_CONTENT_MANIFEST',manifest));
  fs.writeFileSync(path.join(web,'locales.js'),asJS('FR_CONTENT_LOCALES',config));
  write(path.join(native,'manifest.json'),manifest);
  write(path.join(native,'locales.json'),config);
  console.log('Prepared offline catalog content packs: '+Object.keys(manifest.packs).join(', '));
  return manifest;
}
module.exports={prepareContentLocales,sourceTexts,reviewApproved,inspectReleaseCoverage};
if(require.main===module)prepareContentLocales();
