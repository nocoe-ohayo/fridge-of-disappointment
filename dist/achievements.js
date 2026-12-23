(function (root) {
  'use strict';

  const KEY = 'fridge.challenge-achievements.v1';
  const DAY_MS = 86400000;
  const UNKNOWN_ORIGIN = /^(?:origin unspecified|unspecified|unknown|international|world|global|mixed|n\/a)$/i;

  function localDay(date = new Date()) {
    if (typeof date === 'string') {
      return dayNumber(date) === null ? null : date;
    }
    if (!(date instanceof Date) || !Number.isFinite(date.getTime())) return null;
    const year = date.getFullYear();
    if (year < 1 || year > 9999) return null;
    return String(year).padStart(4, '0') + '-' +
      String(date.getMonth() + 1).padStart(2, '0') + '-' +
      String(date.getDate()).padStart(2, '0');
  }

  // Gregorian civil dates are indexed at UTC midnight, so daylight-saving
  // changes and time-of-day offsets never break consecutive local dates.
  function dayNumber(day) {
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
    const [year, month, dayOfMonth] = day.split('-').map(Number);
    if (year < 1 || month < 1 || month > 12 || dayOfMonth < 1 || dayOfMonth > 31) return null;
    const date = new Date(0);
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCFullYear(year, month - 1, dayOfMonth);
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== dayOfMonth) return null;
    return date.getTime() / DAY_MS;
  }

  function knownCountry(country) {
    return typeof country === 'string' && country.trim() &&
      !UNKNOWN_ORIGIN.test(country.trim()) ? country.trim() : null;
  }

  function validID(id) {
    return typeof id === 'string' && !!id.trim() && id.length <= 256;
  }

  function keyOf(event) {
    return JSON.stringify([event.day, event.id]);
  }

  function sanitize(value) {
    if (!Array.isArray(value)) return [];
    const map = new Map();
    for (const event of value) {
      if (!event || !validID(event.id) || typeof event.day !== 'string' || dayNumber(event.day) === null) continue;
      const clean = { id: event.id, day: event.day, country: knownCountry(event.country) };
      map.set(keyOf(clean), clean);
    }
    return [...map.values()];
  }

  function createStore(storage) {
    let memory = [];
    function all() {
      try {
        const raw = storage?.getItem(KEY);
        // Retain a pending in-memory update if the browser denied writing.
        const persisted = raw == null ? [] : sanitize(JSON.parse(raw));
        memory = sanitize([...persisted, ...memory]);
      } catch { /* malformed or unavailable storage: this session still works */ }
      return memory;
    }

    function record(row, date = new Date()) {
      const id = row?.recipe?.id;
      const day = localDay(date);
      if (!validID(id) || !day || !Number.isInteger(row.total) || row.total < 1 ||
          row.matched !== 0 || (row.compatibility != null && row.compatibility !== 0)) return false;
      const events = all();
      const item = { id, day, country: knownCountry(row.recipe.country) };
      const key = keyOf(item);
      if (events.some(event => keyOf(event) === key)) return false;
      memory = [...events, item];
      try { storage?.setItem(KEY, JSON.stringify(memory)); } catch { /* quota or blocked */ }
      return true;
    }

    function stats(date = new Date(), countries) {
      const today = dayNumber(localDay(date));
      const events = all().filter(event => today === null || dayNumber(event.day) <= today);
      const seen = new Set(events.map(event => event.id));
      const unlocked = [...new Set(events.map(event => event.country).filter(country => country &&
        (!countries || countries.has(country))))].sort();
      const dayIndices = [...new Set(events.map(event => dayNumber(event.day)))].sort((a,b) => a-b);
      let previous = null, run = 0, best = 0;
      for (const day of dayIndices) {
        run = previous !== null && day === previous + 1 ? run + 1 : 1;
        best = Math.max(best,run);
        previous = day;
      }
      const current = today !== null && previous !== null &&
        (previous === today || previous === today - 1) ? run : 0;
      return {
        uniqueRecipes: seen.size,
        distinctEvents: events.length,
        challengeDays: dayIndices.length,
        unlockedCountries: unlocked,
        streak: current,
        longestStreak: best,
        first: seen.size > 0,
        seven: best >= 7
      };
    }
    return Object.freeze({record,stats,events: () => all().map(item=>({...item}))});
  }

  let storage;
  try { storage = root.localStorage; } catch { /* optional browser memory fallback */ }
  const store = createStore(storage);

  function roundedPercent(row) {
    return Math.round((row.matched / row.total) * 1000) / 10;
  }

  function percentText(row) {
    const pct = roundedPercent(row);
    // A result may round to 0% / 100% without being precisely 0% / 100%.
    // In the result UI the actual matched/total ratio is shown alongside it.
    return String(pct) + '% (' + row.matched + '/' + row.total + ')';
  }

  function validConstraints(constraints = {}) {
    const {rate=0,min=null,max=null,minutes=null} = constraints;
    const integerOrNull = (value,minimum) =>
      value == null || (Number.isSafeInteger(value) && value >= minimum);
    return typeof rate === 'number' && Number.isFinite(rate) && rate >= 0 && rate <= 100 &&
      Math.abs(rate*10-Math.round(rate*10)) < 1e-7 &&
      integerOrNull(min,1) && integerOrNull(max,1) && integerOrNull(minutes,1) &&
      !(min != null && max != null && min > max);
  }

  function filterRows(rows, constraints = {}) {
    if (!Array.isArray(rows) || !validConstraints(constraints)) return [];
    const {rate=0,min=null,max=null,minutes=null} = constraints;
    const target = Math.round(rate*10)/10;
    const result = [];
    for (const row of rows) {
      if (!row?.recipe || !validID(row.recipe.id) || !Number.isSafeInteger(row.total) ||
          !Number.isSafeInteger(row.matched) || row.total < 1 ||
          row.matched < 0 || row.matched > row.total) continue;
      // Endpoint selections mean a truly empty or completely available
      // ingredient intersection, regardless of the displayed rounding.
      if (target === 0 ? row.matched !== 0
          : target === 100 ? row.matched !== row.total
          : roundedPercent(row) !== target) continue;
      if (min != null && row.total < min) continue;
      if (max != null && row.total > max) continue;
      // Unknown or zero source times cannot be claimed as within a limit.
      const knownTime = row.recipe.minutes;
      if (minutes != null && !(Number.isFinite(knownTime) && knownTime > 0 && knownTime <= minutes)) continue;
      result.push(row);
    }
    return result.sort((left,right)=>
      Math.abs(left.matched/left.total*100-target)-Math.abs(right.matched/right.total*100-target) ||
      right.total-left.total ||
      (left.recipe.id<right.recipe.id?-1:left.recipe.id>right.recipe.id?1:0));
  }

  const AWARDS=Object.freeze([
    Object.freeze({label:'achievementFirst',metric:'uniqueRecipes',target:1,criterion:'achievementCriterionRecipes'}),
    Object.freeze({label:'achievementRecipe5',metric:'uniqueRecipes',target:5,criterion:'achievementCriterionRecipes'}),
    Object.freeze({label:'achievementRecipe25',metric:'uniqueRecipes',target:25,criterion:'achievementCriterionRecipes'}),
    Object.freeze({label:'achievementRecipe100',metric:'uniqueRecipes',target:100,criterion:'achievementCriterionRecipes'}),
    Object.freeze({label:'achievementRecipe500',metric:'uniqueRecipes',target:500,criterion:'achievementCriterionRecipes'}),
    Object.freeze({label:'achievementRecipe1000',metric:'uniqueRecipes',target:1000,criterion:'achievementCriterionRecipes'}),
    Object.freeze({label:'achievementStreak3',metric:'longestStreak',target:3,criterion:'achievementCriterionStreak'}),
    Object.freeze({label:'achievementSeven',metric:'longestStreak',target:7,criterion:'achievementCriterionStreak'}),
    Object.freeze({label:'achievementStreak14',metric:'longestStreak',target:14,criterion:'achievementCriterionStreak'}),
    Object.freeze({label:'achievementStreak30',metric:'longestStreak',target:30,criterion:'achievementCriterionStreak'}),
    Object.freeze({label:'achievementStreak100',metric:'longestStreak',target:100,criterion:'achievementCriterionStreak'}),
    Object.freeze({label:'achievementDays10',metric:'challengeDays',target:10,criterion:'achievementCriterionDays'}),
    Object.freeze({label:'achievementDays30',metric:'challengeDays',target:30,criterion:'achievementCriterionDays'}),
    Object.freeze({label:'achievementDays100',metric:'challengeDays',target:100,criterion:'achievementCriterionDays'}),
    Object.freeze({label:'achievementDays365',metric:'challengeDays',target:365,criterion:'achievementCriterionDays'}),
    Object.freeze({label:'achievementOrigin1',metric:'origins',target:1,criterion:'achievementCriterionOrigins'}),
    Object.freeze({label:'achievementOrigin5',metric:'origins',target:5,criterion:'achievementCriterionOrigins'}),
    Object.freeze({label:'achievementOrigin20',metric:'origins',target:20,criterion:'achievementCriterionOrigins'}),
    Object.freeze({label:'achievementOrigin50',metric:'origins',target:50,criterion:'achievementCriterionOrigins'}),
    Object.freeze({label:'achievementOrigin100',metric:'origins',target:100,criterion:'achievementCriterionOrigins'}),
  ]);
  function achievementCatalog(state) {
    return AWARDS.map(award=>{
      const count=award.metric==='origins' ? state.unlockedCountries.length : state[award.metric];
      const progress=Number.isSafeInteger(count) && count>0 ? Math.min(count,award.target):0;
      return {...award,unlocked:progress>=award.target,progress};
    });
  }

  function open(ctx) {
    const body=ctx.navigate(ctx.t('achievements'));
    const countries=new Set((ctx.recipes||[]).map(recipe=>knownCountry(recipe.country)).filter(Boolean));
    const state=store.stats(new Date(),countries);
    const area=ctx.el('section',undefined,'achievement-page');
    const streakBox=ctx.el('div',undefined,'achievement-streak');
    const streakLabel=ctx.el('div',ctx.t('streak'),'achievement-streak-label');
    const streakValue=ctx.el('strong',ctx.t('days',{n:state.streak}),'achievement-streak-value');
    const runs=ctx.el('div',undefined,'achievement-metrics');
    function metric(label,value) {
      const card=ctx.el('div',undefined,'achievement-metric');
      card.append(ctx.el('span',ctx.t(label),'achievement-metric-label'),
        ctx.el('strong',String(value),'achievement-metric-value'));
      return card;
    }
    runs.append(metric('longestStreak',ctx.t('days',{n:state.longestStreak})),
      metric('totalChallenges',state.uniqueRecipes),
      metric('unlockedCountries',state.unlockedCountries.length+' / '+countries.size));
    streakBox.append(streakLabel,streakValue,runs);
    area.append(streakBox);

    const awards=ctx.el('div',undefined,'achievement-awards');
    const catalog=achievementCatalog(state);
    area.append(ctx.el('h3',ctx.t('achievementCompletion',{n:catalog.filter(award=>award.unlocked).length,total:catalog.length}),'achievement-section-title'));
    area.append(ctx.el('p',ctx.t('achievementLocalNote'),'achievement-note'));
    for (const award of catalog) {
      const awardCard=ctx.el('div',undefined,'achievement-award');
      awardCard.dataset.unlocked=String(award.unlocked);
      const icon=ctx.el('span',award.unlocked?'✓':'○','achievement-medallion');
      icon.setAttribute('aria-hidden','true');
      const main=ctx.el('div',undefined,'achievement-award-main');
      main.append(ctx.el('strong',ctx.t(award.label)),ctx.el('span',ctx.t(award.criterion,{n:award.target})),ctx.el('span',ctx.t(award.unlocked?'unlocked':'locked')));
      awardCard.append(icon,main,ctx.el('span',award.progress+'/'+award.target,'achievement-progress'));
      awards.append(awardCard);
    }
    area.append(awards);
    if(ctx.holiday?.earned){
      const card=ctx.el('div',undefined,'achievement-award');
      card.dataset.unlocked='true';
      const icon=ctx.el('span','✦','achievement-medallion');icon.setAttribute('aria-hidden','true');
      const main=ctx.el('div',undefined,'achievement-award-main');
      main.append(ctx.el('strong',ctx.holiday.title+' · '+ctx.holiday.earned),ctx.el('span',ctx.holiday.unlocked));
      card.append(icon,main);area.append(card);
    }
    if (state.first) {
      const title=ctx.el('h3',ctx.t('unlockedCountries'),'achievement-section-title');
      const chips=ctx.el('ul',undefined,'achievement-countries');
      state.unlockedCountries.sort((a,b)=>String(ctx.countryName(a)).localeCompare(String(ctx.countryName(b))))
        .forEach(country=>chips.append(ctx.el('li',ctx.countryName(country),'achievement-country')));
      if(chips.children.length) area.append(title,chips);
    } else area.append(ctx.el('p',ctx.t('achievementsEmpty'),'achievement-note'));
    body.append(area);
    return state;
  }

  function openAdvanced(ctx) {
    const body=ctx.navigate(ctx.t('advancedChallenge'));
    const area=ctx.el('section',undefined,'advanced-challenge');
    const form=ctx.el('form',undefined,'advanced-fields');
    function field(label,id,config) {
      const wrap=ctx.el('label',undefined,'advanced-field');
      wrap.htmlFor=id;
      const text=ctx.el('span',ctx.t(label),'advanced-field-label');
      const input=ctx.el('input',undefined,'advanced-input');
      input.id=id; input.name=id;input.type='number';
      input.min=String(config.min);
      input.step=String(config.step);
      input.inputMode=config.step===1?'numeric':'decimal';
      if (config.max != null) input.max=String(config.max);
      input.value=config.value==null?'':String(config.value);
      if(config.optional) input.placeholder=ctx.t('any');
      else input.required=true;
      wrap.append(text,input);
      form.append(wrap);
      return input;
    }
    const rate=field('matchRate','advanced-rate',{min:0,max:100,step:.1,value:0});
    const min=field('minIngredients','advanced-min',{min:1,step:1,optional:true});
    const max=field('maxIngredients','advanced-max',{min:1,step:1,optional:true});
    const minutes=field('maxCookingTime','advanced-minutes',{min:1,step:1,optional:true});
    const note=ctx.el('p',ctx.t('challengeRounding'),'achievement-note advanced-rounding');
    const status=ctx.el('p','','advanced-status'); status.setAttribute('role','status');
    const resultList=ctx.el('div',undefined,'advanced-results');
    const button=ctx.button(ctx.t('findChallenge'),'primary',find);
    button.type='submit';
    form.append(button);
    function num(input) {
      if (!input.value.trim()) return null;
      return input.valueAsNumber;
    }
    function find(event) {
      event?.preventDefault();
      resultList.replaceChildren();
      status.textContent='';
      // Input validation uses the browser's native numeric constraints and
      // the exact same constraint checker as the selector algorithm.
      if(!form.checkValidity()) { form.reportValidity();return; }
      const constraints={rate:num(rate),min:num(min),max:num(max),minutes:num(minutes)};
      if (!validConstraints(constraints)) {
        status.textContent=ctx.t('noChallenge');
        return;
      }
      const all=typeof ctx.challengeRows==='function'
        ? ctx.challengeRows()
        : (ctx.recipes||[]).map(recipe=>ctx.evaluate(recipe));
      const rows=filterRows(all,constraints);
      if(!rows.length){ status.textContent=ctx.t('noChallenge');return; }
      let shown=0;
      function showMore(){
        const previousMore=resultList.querySelector('.advanced-more');
        previousMore?.remove();
        for(const row of rows.slice(shown,shown+24)){
          const item=ctx.button('', 'advanced-result', ()=>ctx.openRecipe(row.recipe,{challenge:true}));
          const name=ctx.el('div',ctx.recipeName(row.recipe),'advanced-recipe-name');
          const value=ctx.el('strong',percentText(row),'advanced-score');
          const country=ctx.el('small',ctx.countryName(row.recipe.country),'advanced-country');
          item.append(name,value,country);
          resultList.append(item);
        }
        shown=Math.min(shown+24,rows.length);
        if(shown<rows.length) {
          const more=ctx.button(ctx.t('more'),'hero-action advanced-more',showMore);
          resultList.append(more);
        }
      }
      status.textContent=ctx.t('recipeCount',{n:rows.length});
      showMore();
    }
    form.addEventListener('submit',find);
    area.append(form,note,status,resultList);body.append(area);
  }

  const api=Object.freeze({
    record: store.record, stats:store.stats, open, openAdvanced,
    createStore, achievementCatalog, localDay, dayNumber, knownCountry, validConstraints, filterRows, roundedPercent, percentText
  });
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.FridgeAchievements=api;
})(globalThis);
