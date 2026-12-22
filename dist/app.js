'use strict';
const $=id=>document.getElementById(id), D=globalThis.FR_DATA, E=globalThis.Fridge;
const C=E.buildCatalog(D.catalog),VERSION='1.0.0',KEY='fridge.pantry.v1';
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
let initial=read(KEY,null);let pantry=new Set(Array.isArray(initial)?initial.filter(x=>C.records.has(x)):[]),mode='inverse',shown=8,results=[];
let theme=read('fridge.theme','auto');function applyTheme(){document.documentElement.dataset.theme=theme==='auto'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):theme}
applyTheme();$('theme').onclick=()=>{theme=document.documentElement.dataset.theme==='dark'?'light':'dark';save('fridge.theme',theme);applyTheme()};
$('total-dishes').textContent=D.recipes.length;$('country-count').textContent=new Set(D.recipes.map(r=>r.country)).size+' countries · fully offline';$('version').textContent=VERSION;
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function btn(text,cls,fn){const n=el('button',text,cls);n.type='button';n.onclick=fn;return n}
for(const country of [...new Set(D.recipes.map(r=>r.country))].sort()){$('country').append(new Option(country,country))}
for(const category of [...new Set(D.recipes.map(r=>r.category))].sort()){$('category').append(new Option(category[0].toUpperCase()+category.slice(1),category))}
function renderSuggestions(){const query=$('search').value;const x=C.search(query,query.trim()?12:5).filter(a=>!pantry.has(a.id));const box=$('suggestions');box.replaceChildren();
 if(!x.length){box.append(el('span','No matching ingredients. Try another name.','empty-small'));return}
 for(const item of x){const b=btn('', 'suggestion',()=>add(item.id));b.append(el('span',item.name),el('small','+ Add'));box.append(b)}
}
function renderPantry(){const chips=$('chips');chips.replaceChildren();$('pantry-count').textContent=pantry.size+(pantry.size===1?' item':' items');
 for(const id of pantry){const chip=el('span',undefined,'chip');chip.append(el('span',C.records.get(id).name));const b=btn('×','',()=>{pantry.delete(id);persist()});b.setAttribute('aria-label','Remove '+C.records.get(id).name);chip.append(b);chips.append(chip)}
 if(!pantry.size)chips.append(el('span','Your pantry is empty.','empty-small'));$('clear').disabled=!pantry.size;renderSuggestions();}
function persist(){save(KEY,[...pantry]);shown=8;renderPantry();renderResults()}
function add(id){if(C.records.has(id)){pantry.add(id);$('search').value='';persist()}}
$('search').addEventListener('input',renderSuggestions);
function addInput(){const q=$('search').value.trim();if(!q){$('search').focus();return}const id=C.exact(q);if(id){add(id);return}const matches=C.search(q,12).filter(x=>!pantry.has(x.id));if(matches.length===1){add(matches[0].id);return}$('suggestions').prepend(el('span',matches.length?'Choose a matching ingredient below.':'Ingredient not found in catalog.','empty-small'));}
$('add').onclick=addInput;$('search').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addInput()}};
$('sample').onclick=()=>{pantry=new Set(['egg','rice','tomato','milk','bread'].filter(x=>C.records.has(x)));persist()};$('clear').onclick=()=>{pantry.clear();persist()};
for(const id of ['country','category','max-time'])$(id).onchange=()=>{shown=8;renderResults()};
for(const m of ['inverse','normal'])$('mode-'+m).onclick=()=>{mode=m;shown=8;$('mode-inverse').setAttribute('aria-pressed',String(mode==='inverse'));$('mode-normal').setAttribute('aria-pressed',String(mode==='normal'));renderResults()};
const pct=n=>E.percentage(n)+'%';
function details(x){const root=$('dialog-body');root.replaceChildren(el('div',x.recipe.country+' / '+x.recipe.category.toUpperCase(),'eyebrow'),el('h2',x.recipe.name),el('p',x.recipe.minutes+' min total · '+x.total+' distinct ingredient IDs'),el('div',pct(x.disappointment)+' disappointment · '+pct(x.compatibility)+' compatibility','detail-score'));
 for(const [heading,list] of [['Missing ingredients ('+x.missing.length+')',x.missing],['Matched ingredients ('+x.have.length+')',x.have]]){root.append(el('h3',heading));if(list.length){const u=el('ul');list.forEach(i=>u.append(el('li',i.name)));root.append(u)}else root.append(el('p','None.'))}
 root.append(el('p','This is an ingredient-ID match, not a cooking or allergy assessment. The app does not evaluate quantities or substitutions.'));$('dialog').showModal()}
function empty(heading,description){const node=el('div',undefined,'empty');node.append(el('h3',heading),el('p',description));$('hero').replaceChildren(node)}
function renderResults(){
 const country=$('country').value,category=$('category').value,maxMinutes=Number($('max-time').value)||0;
 results=E.rankRecipes(D.recipes,pantry,{mode,country,category,maxMinutes});$('hero').replaceChildren();$('result-list').replaceChildren();$('more').hidden=true;
 if(!pantry.size){$('status').textContent='Waiting for your inventory.';empty('Start with what you have.','Add at least one ingredient or try the sample pantry.');return}
 if(!results.length){$('status').textContent='No recipes match your filters.';empty('Nothing in this category.','Relax your filters to see more results.');return}
 const zero=results.filter(r=>r.matched===0).length;$('status').textContent=results.length+' recipes evaluated · '+zero+' with zero matching ingredients';
 const x=results[0],r=x.recipe,hero=el('article',undefined,'hero'),left=el('div'),gauge=el('div',undefined,'gauge');left.append(el('div',mode==='inverse'?'TOP INVERSE MATCH':'TOP NORMAL MATCH','eyebrow hero-label'),el('h3',r.name),el('p',r.country+' · '+r.minutes+' min · '+x.missing.length+'/'+x.total+' ingredients missing'),btn('View ingredient breakdown','hero-action',()=>details(x)));
 gauge.append(el('strong',pct(mode==='inverse'?x.disappointment:x.compatibility)),el('span',mode==='inverse'?'MISSING':'MATCHED'));hero.append(left,gauge);$('hero').append(hero);
 for(const y of results.slice(1,shown+1)){const card=btn('','recipe-card',()=>details(y)),top=el('div',undefined,'card-top');top.append(el('span',y.recipe.country,'country'),el('span',pct(mode==='inverse'?y.disappointment:y.compatibility), 'score'));card.append(top,el('h3',y.recipe.name),el('p',y.recipe.minutes+' min · '+y.recipe.category));const bar=el('progress',undefined,'mini-bar');bar.max=y.total;bar.value=mode==='inverse'?y.missing.length:y.matched;bar.setAttribute('aria-label','Ingredient score');card.append(bar);const foot=el('div',undefined,'card-foot');foot.append(el('span',y.missing.length+' missing'),el('span',y.matched+' matched'));card.append(foot);$('result-list').append(card)}
 $('more').hidden=results.length<=shown+1;
}
$('more').onclick=()=>{shown+=12;renderResults()};$('close-dialog').onclick=()=>$('dialog').close();
$('about').onclick=()=>{const root=$('dialog-body');root.replaceChildren(el('div','FRIDGE / ABOUT','eyebrow'),el('h2','Fridge of Disappointment'),el('p','Version '+VERSION+' · Local-first recipe discovery'),el('p','A deterministic reverse recommendation engine. Ingredient records derived from '+D.source.name+' '+D.source.version+'; '+D.source.attribution+'; '+D.source.license+'.'),el('p','No accounts, telemetry, network services or AI in the ranking. This is a humorous exploration tool, not dietary advice.'));const links=el('div',undefined,'links');for(const [name,url] of [['Dataset',D.source.url],['Data license',D.source.licenseUrl]]){const a=el('a',name);a.href=url;a.target='_blank';a.rel='noreferrer';links.append(a)}root.append(links,el('h3','Updates'),el('div','This is a standalone preview release. Online update checks are disabled until a release repository is configured. Future packages use versioned builds.','update'));$('dialog').showModal()};
renderPantry();renderResults();
