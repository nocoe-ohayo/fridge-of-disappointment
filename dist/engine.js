/* MIT — pure, deterministic recipe ranking. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Fridge=api;})(globalThis,function(){
'use strict';
const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const aliases={eggs:'egg',egg:'egg',onions:'onion',tomatoes:'tomato',potatoes:'potato','cooking oil':'oil','black pepper':'black-pepper','white pepper':'white-pepper','tomato paste':'tomatopaste','bell pepper':'bell-pepper','bell peppers':'bell-pepper','scallions':'greenonion','spring onions':'greenonion','scallion':'greenonion','plain flour':'flour'};
function buildCatalog(catalog){
 const records=new Map(catalog.map(x=>[x.id,x])), keys=new Map();
 for(const x of catalog){for(const s of [x.id,x.name,...x.aliases]){const k=normalize(s);if(!keys.has(k))keys.set(k,new Set());keys.get(k).add(x.id);}}
 function exact(s){const k=normalize(s);if(!k)return null;if(aliases[k]&&records.has(aliases[k]))return aliases[k];if(records.has(k))return k;const hits=keys.get(k);return hits?.size===1?[...hits][0]:null;}
 function search(s,limit=12){const q=normalize(s);if(!q)return [...catalog].sort((a,b)=>b.count-a.count||a.id.localeCompare(b.id)).slice(0,limit);
 const rank=x=>[x.id,x.name,...x.aliases].reduce((v,a)=>{a=normalize(a);return Math.max(v,a===q?4:a.startsWith(q)?3:a.split(' ').some(t=>t.startsWith(q))?2:a.includes(q)?1:0)},0);
 return catalog.map(x=>({x,r:rank(x)})).filter(y=>y.r>0).sort((a,b)=>b.r-a.r||b.x.count-a.x.count||a.x.id.localeCompare(b.x.id)).slice(0,limit).map(y=>y.x);}
 return {records,exact,search};
}
function evaluate(recipe,pantry){
 const s=pantry instanceof Set?pantry:new Set(pantry);const entries=[...new Map(recipe.ingredients.map(i=>[i.id,i])).values()];
 if(!entries.length)throw new Error('Recipe has no ingredient IDs');
 const missing=entries.filter(i=>!s.has(i.id)),have=entries.filter(i=>s.has(i.id));
 const total=entries.length,matched=have.length;
 return {recipe,total,matched,missing,have,compatibility:matched/total,disappointment:missing.length/total};
}
function rankRecipes(recipes,pantry,opts={}){
 const s=new Set(pantry); if(!s.size)return [];
 const list=recipes.filter(r=>(!opts.country||r.country===opts.country)&&(!opts.category||r.category===opts.category)&&(!opts.maxMinutes||(r.minutes>0&&r.minutes<=opts.maxMinutes)));
 const results=list.map(r=>evaluate(r,s));const forward=opts.mode==='normal';
 // Cross multiplication compares exact fractions: no rounding or floating-point tie artifacts.
 results.sort((a,b)=>{const cross=a.matched*b.total-b.matched*a.total;if(cross!==0)return forward?-cross:cross;
 const secondary=forward?b.matched-a.matched:b.missing.length-a.missing.length;
 return secondary||(a.recipe.id<b.recipe.id?-1:a.recipe.id>b.recipe.id?1:0);});
 return results;
}
const percentage=x=>Math.round(x*1000)/10;
return {normalize,buildCatalog,evaluate,rankRecipes,percentage};
});
