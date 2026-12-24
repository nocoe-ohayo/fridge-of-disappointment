#!/usr/bin/env node
// Reuse the exact checked-in dataset and locale packs without duplicating them.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {execFileSync}=require('node:child_process');
const root = path.resolve(__dirname, '..');
require('./prepare-data.cjs').prepareData();
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const out = path.join(root,'ios','Generated');
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'newyear-copy.json'),JSON.stringify(require('../dist/newyear.js').messages));
const sceneOut=path.join(out,'ApplianceScene');
fs.mkdirSync(sceneOut,{recursive:true});
for(const name of ['appliance-scene.html','holiday.js','christmas-turkey.svg','appliance-scene.css','appliance-ui.js','appliance-fluid.js','appliance-volume.js','appliance-vapor.js'])fs.copyFileSync(path.join(root,'dist',name),path.join(sceneOut,name));

const data = JSON.parse(read('dist/data.js').replace(/^globalThis\.FR_DATA\s*=\s*/,'').replace(/;\s*$/,''));
const engine = require('../dist/engine.js');
const guidance = require('../dist/recipe-guidance.js');
const localeSource = read('dist/i18n.js');
// The shared dictionaries extend themselves through these two CommonJS
// lookups. A bare VM without require silently drops all feature labels.
const featureModules=new Set(['./feature-strings.js','./extra-strings.js']);
const sandbox = { module:{exports:{}}, Intl, TextEncoder, btoa, atob, console,
  require:name=>{if(!featureModules.has(name))throw Error('Unexpected locale import: '+name);return require(path.join(root,'dist',name));} };
vm.createContext(sandbox);
vm.runInContext(localeSource+'\nmodule.exports.searchAliases=LOCALE_SEARCH_ALIASES;',sandbox,{filename:'dist/i18n.js'});
const lang=sandbox.module.exports;
const app=read('dist/app.js');
function extractObject(name, source, frozen = true){
  const marker=frozen?'const '+name+' = Object.freeze(':'const '+name+' = ';
  const at=source.indexOf(marker);
  if(at<0)throw new Error('Missing shared table: '+name);
  const first=source.indexOf('{',at);
  const end=source.indexOf(frozen?'\n});':'\n  };',first);
  if(end<0)throw new Error('Unterminated shared table: '+name);
  const literal=source.slice(first,source.indexOf('}',end)+1);
  return vm.runInNewContext('('+literal+')');
}
const symbolic = new Set(['en-x-upside','en-x-sga','en-x-emoji','en-x-morse','en-x-hiero','en-x-leet','en-x-binary','en-x-ai','en-x-token','sux-x-approx','en-x-hex','en-x-base64','en-x-zalgo','en-x-braille','zxx-x-silent','en-x-python','en-x-c','en-x-sql','en-GB-x-ipa','en-US-x-ipa']);
const ordered=lang.orderedLocaleIds();
if(new Set(ordered).size!==Object.keys(lang.LOCALE_NAMES).length || ordered.some(id=>!Object.hasOwn(lang.LOCALE_NAMES,id)))throw Error('Invalid factory language order');
const options=ordered.map(id=>{
  const name=lang.LOCALE_NAMES[id];
  let english='';
  try{english=new Intl.DisplayNames(['en'],{type:'language'}).of(id)||'';}catch{}
  return {id,name,search:[id,name,lang.searchAliases[id]||'',english].join(' '),notice:lang.PARODY_NOTICE_IDS.includes(id),symbolic:symbolic.has(id),featured:id.endsWith('-x-nacho')};
});
const countries=[...new Set(data.recipes.map(r=>r.country))].sort();
const countryLabels=Object.fromEntries(options.map(({id})=>[id,Object.fromEntries(countries.map(c=>{let label=c;try{label=lang.countryLabel(c,id);}catch{}return [c,label]}))]));
const localization={options,dictionaries:lang.DICTIONARIES,countryLabels,chineseIngredients:extractObject('ZH_INGREDIENTS',app),chineseRecipes:extractObject('ZH_RECIPES',app),inputAliases:extractObject('aliases',read('dist/engine.js'),false)};
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value)+'\n');
write('catalog.json',{...data,recipes:data.recipes.map(r=>({...r,guidanceEn:guidance.guidanceFor(r,'en',localization.chineseRecipes[r.id]),guidanceZh:guidance.guidanceFor(r,'zh-Hans',localization.chineseRecipes[r.id])}))});
write('languages.json',localization);
fs.copyFileSync(path.join(root,'DATA-LICENSE.md'),path.join(out,'DataLicense.txt'));
fs.copyFileSync(path.join(root,'LICENSE'),path.join(out,'License.txt'));
if(options.length!==120||data.recipes.length<1000||data.catalog.length<755)throw Error('Unexpected data baseline');
const pantries=[[],['egg','rice','tomato','milk','bread'],['chicken','garlic','oil'],['onion','salt','butter'],['rice']];
for(let i=0;i<32;i++)pantries.push(Array.from({length:1+(i%9)},(_,j)=>data.catalog[(i*29+j*137)%data.catalog.length].id));
const fixtures=[];
for(const pantry of pantries)for(const mode of ['inverse','normal'])for(const filter of [{},{country:'Italy'},{category:'soup',maxMinutes:30}]){
  const ranked=engine.rankRecipes(data.recipes,pantry,{mode,...filter});
  fixtures.push({pantry,mode,filter,ids:ranked.map(r=>r.recipe.id),scores:ranked.slice(0,10).map(r=>({matched:r.matched,total:r.total}))});
}
write('ranking-fixtures.json',fixtures);
for(const [dir,file] of [['KunWelcome','kun-welcome.svg'],['KunExile','kun-exile.svg']]){
  const folder=path.join(root,'ios','Assets.xcassets',dir+'.imageset');
  fs.mkdirSync(folder,{recursive:true});
  fs.copyFileSync(path.join(root,'dist',file),path.join(folder,file));
  fs.writeFileSync(path.join(folder,'Contents.json'),JSON.stringify({images:[{filename:file,idiom:'universal'}],info:{author:'xcode',version:1},properties:{'preserves-vector-representation':true}},null,2)+'\n');
}
for(const icon of ['youtube','tiktok','douyin','bilibili','google']){
  const folder=path.join(root,'ios','Assets.xcassets','Brand-'+icon+'.imageset');
  fs.mkdirSync(folder,{recursive:true});
  const normal='brand-'+icon+'.svg';
  fs.copyFileSync(path.join(root,'dist',normal),path.join(folder,normal));
  const images=[{filename:normal,idiom:'universal'}];
  const dark='brand-'+icon+'-dark.svg';
  if(fs.existsSync(path.join(root,'dist',dark))){
    fs.copyFileSync(path.join(root,'dist',dark),path.join(folder,dark));
    images.push({filename:dark,idiom:'universal',appearances:[{appearance:'luminosity',value:'dark'}]});
  }
  fs.writeFileSync(path.join(folder,'Contents.json'),JSON.stringify({images,info:{author:'xcode',version:1},properties:{'preserves-vector-representation':true}},null,2)+'\n');
}
if(process.platform==='darwin'){
  const folder=path.join(root,'ios','Assets.xcassets','AppIcon.appiconset');fs.mkdirSync(folder,{recursive:true});
  execFileSync('sips',['-s','format','png','-z','1024','1024',path.join(root,'desktop','icon.png'),'--out',path.join(folder,'AppIcon.png')]);
  fs.writeFileSync(path.join(folder,'Contents.json'),JSON.stringify({images:[{filename:'AppIcon.png',idiom:'universal',platform:'ios',size:'1024x1024'}],info:{author:'xcode',version:1}},null,2)+'\n');
}
// Generated/ is intentionally ignored by Git; restore the dedicated atlas
// from the tracked data directory and register it in PBXResourcesBuildPhase.
execFileSync(process.execPath,[path.join(root,'scripts','install-native-atlas.cjs'),root,path.join(root,'data','atlas-geometry.json')],{stdio:'inherit'});
console.log(`Prepared ${options.length} interface languages, ${data.recipes.length} recipes, ${data.catalog.length} ingredients, ${fixtures.length} reference ranking cases.`);
