(function(root){
  'use strict';
  const zeroMatch = rows => rows.filter(r => r && r.total > 0 && r.matched === 0 && r.compatibility === 0)
    .slice().sort((a,b)=>a.recipe.id<b.recipe.id?-1:a.recipe.id>b.recipe.id?1:0);
  function localDay(now=new Date()) {
    return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  }
  function daily(rows,day=localDay()) {
    const eligible=zeroMatch(rows);
    if(!eligible.length)return null;
    const [y,m,d]=String(day).split('-').map(Number);
    const epochDay=Math.floor(Date.UTC(y,m-1,d)/86400000);
    if(!Number.isFinite(epochDay))return null;
    return eligible[((epochDay%eligible.length)+eligible.length)%eligible.length];
  }
  function random(rows,previousId,draw=Math.random) {
    const eligible=zeroMatch(rows);
    if(!eligible.length)return null;
    const pool=eligible.length>1?eligible.filter(r=>r.recipe.id!==previousId):eligible;
    return pool[Math.min(pool.length-1,Math.max(0,Math.floor(draw()*pool.length)))];
  }
  const api={zeroMatch,localDay,daily,random};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.FridgeChallenges=api;
})(globalThis);
