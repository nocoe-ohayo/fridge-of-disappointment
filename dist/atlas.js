/* Offline world cuisine explorer. Geography: Natural Earth (public domain). */
(function(root,factory) {
  var api=factory();
  if (typeof module==="object" && module.exports) module.exports=api;
  else root.FridgeAtlas=api;
})(globalThis,function() {
  "use strict";
  const SVG_NS="http://www.w3.org/2000/svg";
  const UNKNOWN="Origin unspecified";
  const PAGE=40;
  const FALLBACK={
    atlas:"World cuisine map",selectCountry:"Choose a country or region",searchCountries:"Search countries and regions",
    atlasUnknown:"Origin unspecified",recipeCount:"{n} recipes",backToMap:"Back to map",noRecipes:"No recipes",
    more:"Show more",recipes:"Recipes",atlasKoreaNote:"The recipe source labels this origin simply as Korea. The map groups both parts of the peninsula without assigning these recipes to either country.",
    globalPersonal:"Personal disappointment"
  };
  function groupRecipes(recipes) {
    const groups=new Map();
    for (const recipe of recipes||[]) {
      const raw=typeof recipe.country==="string"&&recipe.country.trim()?recipe.country:UNKNOWN;
      if(!groups.has(raw))groups.set(raw,[]);
      groups.get(raw).push(recipe);
    }
    return groups;
  }
  function personalMissing(recipes,pantry) {
    const have=pantry instanceof Set?pantry:new Set(pantry||[]);
    let sum=0,n=0;
    for(const r of recipes||[]) {
      const required=new Set((r.ingredients||[]).map(i=>i?.id).filter(id=>typeof id==="string"&&id.length));
      if(!required.size)continue; // structurally invalid recipe, not a fabricated score
      let missing=0;for(const id of required)if(!have.has(id))missing++;
      sum+=missing/required.size;n++;
    }
    return n?{mean:sum/n,sample:n}:null;
  }
  function geometryPath(entry) {
    return entry.rings.map(ring=>"M"+ring.map(p=>p.join(",")).join("L")+"Z").join("");
  }
  function normalize(text) {
    return String(text??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase().trim();
  }
  function open(ctx) {
    const geometry=rootGeometry();
    const t=(key,values={})=>{
      let msg=ctx.t(key,values);
      if(typeof msg!=="string"||msg===key||!msg.trim())msg=FALLBACK[key]||key;
      return msg.replace(/\{(\w+)\}/g,(m,k)=>k in values?String(values[k]):m);
    };
    const groups=groupRecipes(ctx.recipes);
    const body=ctx.navigate(t("atlas"));
    const panel=ctx.el("section",undefined,"atlas-panel");
    body.append(panel);
    const locale=document.documentElement.lang||undefined;
    const fmt=(x,d)=>{
      try {return new Intl.NumberFormat(locale,{maximumFractionDigits:d||0}).format(x);}
      catch {return new Intl.NumberFormat("en",{maximumFractionDigits:d||0}).format(x);}
    };
    const countryLabel=raw=>raw===UNKNOWN?t("atlasUnknown"):(ctx.countryName(raw)||raw);
    const recipeCount=n=>t("recipeCount",{n:fmt(n)});
    const score=rows=>personalMissing(rows,ctx.pantry());
    const percent=value=>fmt(value.mean*100,1)+"%";
    const compare=(a,b)=>{
      if(a===UNKNOWN)return b===UNKNOWN?0:1;
      if(b===UNKNOWN)return -1;
      try{return countryLabel(a).localeCompare(countryLabel(b),locale);}
      catch{return countryLabel(a).localeCompare(countryLabel(b));}
    };
    const originKeys=[...groups.keys()].sort(compare);
    let mapView, selectedOrigin=null, countryQuery="";
    const mapEntries=geometry?.countries||[];
    const mapByName=new Map(mapEntries.filter(e=>groups.has(e.name)&&e.name!==UNKNOWN).map(e=>[e.name,e]));
    const mapNodes=new Map();
    const keyboardPaths=[];
    function titleFor(raw) {
      const recipes=groups.get(raw)||[];
      const value=score(recipes);
      return [countryLabel(raw),recipeCount(recipes.length),value?t("globalPersonal")+": "+percent(value):""].filter(Boolean).join(" · ");
    }
    function makeSVG(tag,attrs={}) {
      const node=document.createElementNS(SVG_NS,tag);
      for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value));
      return node;
    }
    function attachActivation(node,raw) {
      node.addEventListener("click",()=>selectOrigin(raw));
      node.addEventListener("keydown",ev=>{
        if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();selectOrigin(raw);return;}
        if(!["ArrowLeft","ArrowUp","ArrowRight","ArrowDown","Home","End"].includes(ev.key))return;
        ev.preventDefault();
        const i=keyboardPaths.indexOf(node), n=keyboardPaths.length;
        const target=ev.key==="Home"?0:ev.key==="End"?n-1:(i+(ev.key==="ArrowLeft"||ev.key==="ArrowUp"?-1:1)+n)%n;
        keyboardPaths.forEach((p,k)=>p.setAttribute("tabindex",String(k===target?0:-1)));
        keyboardPaths[target]?.focus();
      });
    }
    function buildMap() {
      const block=ctx.el("div",undefined,"atlas-map-block");
      if(!geometry||!Array.isArray(geometry.countries))return block;
      const figure=ctx.el("figure",undefined,"atlas-figure");
      const svg=makeSVG("svg",{viewBox:geometry.viewBox.join(" "),role:"group","aria-label":t("atlas"),class:"atlas-map",preserveAspectRatio:"xMidYMid meet"});
      const background=makeSVG("rect",{x:0,y:0,width:geometry.viewBox[2],height:geometry.viewBox[3],class:"atlas-ocean","aria-hidden":"true"});
      svg.append(background);
      const inactive=makeSVG("g",{"aria-hidden":"true",class:"atlas-inactive-group"});
      const active=makeSVG("g",{class:"atlas-active-group"});
      const markers=makeSVG("g",{"aria-hidden":"true",class:"atlas-marker-group"});
      svg.append(inactive,active,markers);
      for(const entry of mapEntries) {
        const has=mapByName.get(entry.name)===entry;
        const path=makeSVG("path",{d:geometryPath(entry),"fill-rule":"evenodd",class:has?"atlas-country atlas-has-recipes":"atlas-country atlas-no-recipes"});
        if(has) {
          path.setAttribute("role","button");path.setAttribute("tabindex",keyboardPaths.length?"-1":"0");keyboardPaths.push(path);
          path.setAttribute("aria-label",titleFor(entry.name));
          path.setAttribute("aria-pressed","false");
          const tooltip=makeSVG("title");tooltip.textContent=titleFor(entry.name);
          path.append(tooltip);attachActivation(path,entry.name);active.append(path);
          mapNodes.set(entry.name,[path]);
          if(entry.marker&&Array.isArray(entry.center)) {
            const [cx,cy]=entry.center;
            const hit=makeSVG("circle",{cx,cy,r:8,class:"atlas-marker-hit"});
            const point=makeSVG("circle",{cx,cy,r:3.4,class:"atlas-marker"});
            hit.addEventListener("click",()=>selectOrigin(entry.name));
            point.setAttribute("pointer-events","none");
            markers.append(hit,point);mapNodes.get(entry.name).push(point);
          }
        } else {inactive.append(path);}
      }
      const attribution=ctx.el("figcaption",undefined,"atlas-attribution");
      const source=document.createElement("a");source.href="https://www.naturalearthdata.com/about/terms-of-use/";
      source.textContent="Natural Earth · Public domain";
      source.rel="noopener noreferrer";source.target="_blank";
      attribution.append(source);
      figure.append(svg,attribution);block.append(figure);
      return block;
    }
    function selectOrigin(raw) {
      if(!groups.has(raw))return;
      selectedOrigin=raw;
      const target=mapNodes.get(raw)?.[0];
      if(target)keyboardPaths.forEach(p=>p.setAttribute("tabindex",p===target?"0":"-1"));
      for(const [name,nodes] of mapNodes)for(const node of nodes){
        node.classList.toggle("atlas-selected",name===raw);
        if(node.getAttribute("role")==="button")node.setAttribute("aria-pressed",String(name===raw));
      }
      renderOriginDetails(raw);
    }
    function renderOriginDetails(raw) {
      const recipes=groups.get(raw)||[];
      const list=ctx.el("section",undefined,"atlas-detail");
      const toolbar=ctx.el("div",undefined,"atlas-detail-toolbar");
      const back=ctx.button(t("backToMap"),"atlas-back",()=>renderOverview(true));
      const title=ctx.el("h3",countryLabel(raw),"atlas-detail-heading");
      title.setAttribute("tabindex","-1");
      toolbar.append(back,title);
      const stats=ctx.el("div",undefined,"atlas-stats");
      const count=ctx.el("div",undefined,"atlas-stat");
      count.append(ctx.el("strong",fmt(recipes.length)),ctx.el("span",t("recipes")));
      stats.append(count);
      const value=score(recipes);
      if(value) {
        const s=ctx.el("div",undefined,"atlas-stat");
        s.append(ctx.el("strong",percent(value)),ctx.el("span",t("globalPersonal")));
        stats.append(s);
      }
      list.append(toolbar,stats);
      if(raw==="Korea")list.append(ctx.el("p",t("atlasKoreaNote"),"atlas-source-note"));
      if(raw!==UNKNOWN&&!mapByName.has(raw))list.append(ctx.el("p",t("atlasUnknown"),"atlas-source-note"));
      const recipeList=ctx.el("div",undefined,"atlas-recipe-list");
      list.append(recipeList);
      let limit=PAGE;
      const renderRecipes=()=>{
        recipeList.replaceChildren();
        for(const recipe of recipes.slice(0,limit)) {
          const name=ctx.recipeName(recipe)||recipe.name||recipe.id;
          const row=ctx.button(name,"atlas-recipe-button",()=>ctx.openRecipe(recipe));
          recipeList.append(row);
        }
        if(recipes.length>limit)recipeList.append(ctx.button(t("more")+" · "+fmt(recipes.length-limit),"atlas-more",()=>{
          limit+=PAGE;renderRecipes();
        }));
        if(!recipes.length)recipeList.append(ctx.el("p",t("noRecipes"),"atlas-empty"));
      };
      renderRecipes();
      mapView.replaceChildren(list);
      try{title.focus({preventScroll:false});title.scrollIntoView({block:"nearest"});}catch{title.focus();}
    }
    function renderOverview(focus=false) {
      selectedOrigin=null;
      for(const nodes of mapNodes.values())for(const n of nodes){
        n.classList.remove("atlas-selected");
        if(n.getAttribute("role")==="button")n.setAttribute("aria-pressed","false");
      }
      mapView.replaceChildren();
      const heading=ctx.el("h3",t("selectCountry"),"atlas-select-heading");
      const search=document.createElement("input");
      search.type="search";search.placeholder=t("searchCountries");search.value=countryQuery;
      search.setAttribute("aria-label",t("searchCountries"));search.className="atlas-search";
      const list=ctx.el("div",undefined,"atlas-country-list");
      const renderList=()=>{
        list.replaceChildren();
        const searchTerm=normalize(search.value);
        countryQuery=search.value;
        let count=0;
        for(const raw of originKeys) {
          if(searchTerm&&!normalize(raw+" "+countryLabel(raw)).includes(searchTerm))continue;
          const rows=groups.get(raw)||[];
          const button=ctx.button("", "atlas-country-button",()=>selectOrigin(raw));
          button.append(ctx.el("span",countryLabel(raw),"atlas-country-label"),ctx.el("span",fmt(rows.length),"atlas-country-count"));
          button.setAttribute("aria-label",titleFor(raw));
          if(raw===UNKNOWN)button.classList.add("atlas-unknown");
          list.append(button);count++;
        }
        if(!count)list.append(ctx.el("p",t("noRecipes"),"atlas-empty"));
      };
      search.addEventListener("input",renderList);
      mapView.append(heading,search,list);
      renderList();
      if(focus)search.focus();
    }
    panel.append(buildMap());
    mapView=ctx.el("div",undefined,"atlas-view");panel.append(mapView);
    renderOverview();
    return panel;
  }
  function rootGeometry(){return typeof globalThis.FridgeAtlasGeometry==="object"?globalThis.FridgeAtlasGeometry:null;}
  return {open,groupRecipes,personalMissing,geometryPath};
});
