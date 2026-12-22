'use strict';

const $ = id => document.getElementById(id);
const data = globalThis.FR_DATA;
const engine = globalThis.Fridge;
const catalog = engine.buildCatalog(data.catalog);
const VERSION = '1.1.0';
const PANTRY_KEY = 'fridge.pantry.v1';
const RELEASES = 'https://github.com/nocoe-ohayo/fridge-of-disappointment/releases';
const SAMPLE = ['egg', 'rice', 'tomato', 'milk', 'bread'];

function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function writeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* Keep the current session usable if storage is unavailable. */ }
}

const saved = readLocal(PANTRY_KEY, []);
let pantry = new Set(Array.isArray(saved) ? saved.filter(id => catalog.records.has(id)) : []);
let mode = 'inverse';
let shown = 8;
let theme = readLocal('fridge.theme', 'auto');
let results = [];

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text, className, action) {
  const node = element('button', text, className);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function link(text, href) {
  const node = element('a', text);
  node.href = href;
  node.target = '_blank';
  node.rel = 'noreferrer';
  return node;
}

function pct(number) { return engine.percentage(number) + '%'; }
function activeScore(row) { return mode === 'normal' ? row.compatibility : row.disappointment; }

function applyTheme() {
  const prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = theme === 'auto' ? (prefersDark ? 'dark' : 'light') : theme;
}

function populateFilters() {
  const countries = [...new Set(data.recipes.map(recipe => recipe.country))].sort();
  const categories = [...new Set(data.recipes.map(recipe => recipe.category))].sort();
  for (const country of countries) $('country').append(new Option(country, country));
  for (const category of categories) {
    const label = category[0].toUpperCase() + category.slice(1);
    $('category').append(new Option(label, category));
  }
  $('total-dishes').textContent = data.recipes.length;
  $('country-count').textContent = countries.length + ' countries · works offline';
  $('version').textContent = VERSION;
}

function renderSuggestions() {
  const query = $('search').value;
  const matches = catalog.search(query, query.trim() ? 12 : 5)
    .filter(item => !pantry.has(item.id));
  const box = $('suggestions');
  box.dataset.idle = String(!query.trim() && pantry.size > 0);
  box.replaceChildren();

  if (!matches.length) {
    box.append(element('span', 'No matching ingredients.', 'empty-small'));
    return;
  }
  for (const item of matches) {
    const row = button('', 'suggestion', () => addIngredient(item.id));
    row.append(element('span', item.name), element('small', '+ Add'));
    box.append(row);
  }
}

function renderPantry() {
  const chips = $('chips');
  chips.replaceChildren();
  $('pantry-count').textContent = pantry.size + (pantry.size === 1 ? ' item' : ' items');

  for (const id of pantry) {
    const name = catalog.records.get(id).name;
    const chip = element('span', undefined, 'chip');
    const remove = button('×', '', () => {
      pantry.delete(id);
      pantryChanged();
    });
    remove.setAttribute('aria-label', 'Remove ' + name);
    chip.append(element('span', name), remove);
    chips.append(chip);
  }
  if (!pantry.size) chips.append(element('span', 'Your pantry is empty.', 'empty-small'));
  $('clear').disabled = !pantry.size;
  renderSuggestions();
}

function pantryChanged() {
  writeLocal(PANTRY_KEY, [...pantry]);
  shown = 8;
  renderPantry();
  renderResults();
}

function addIngredient(id) {
  if (!catalog.records.has(id)) return;
  pantry.add(id);
  $('search').value = '';
  pantryChanged();
}

function addInput() {
  const query = $('search').value.trim();
  if (!query) { $('search').focus(); return; }
  const id = catalog.exact(query);
  if (id) { addIngredient(id); return; }

  const matches = catalog.search(query, 12).filter(item => !pantry.has(item.id));
  if (matches.length === 1) { addIngredient(matches[0].id); return; }
  const message = matches.length ? 'Choose an ingredient below.' : 'Ingredient not found.';
  $('suggestions').prepend(element('span', message, 'empty-small'));
}

function showDetails(row) {
  const recipe = row.recipe;
  const body = $('dialog-body');
  body.replaceChildren(
    element('div', recipe.country + ' / ' + recipe.category.toUpperCase(), 'eyebrow'),
    element('h2', recipe.name),
    element('p', recipe.minutes + ' min · ' + row.total + ' ingredients'),
    element('div', pct(row.disappointment) + ' missing · ' + pct(row.compatibility) + ' matched', 'detail-score')
  );
  for (const [title, items] of [['Missing', row.missing], ['Matched', row.have]]) {
    body.append(element('h3', title + ' (' + items.length + ')'));
    if (!items.length) { body.append(element('p', 'None.')); continue; }
    const list = element('ul');
    for (const ingredient of items) list.append(element('li', ingredient.name));
    body.append(list);
  }
  body.append(element('p', 'Matches ingredient IDs only. Not an allergy or nutrition check.'));
  $('dialog').showModal();
}

function renderEmpty(heading, description) {
  const node = element('div', undefined, 'empty');
  node.append(element('h3', heading), element('p', description));
  $('hero').replaceChildren(node);
}

function scoreRing(score) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('class', 'gauge-ring');
  svg.setAttribute('aria-hidden', 'true');
  for (const name of ['ring-track', 'ring-value']) {
    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('cx', '50');
    circle.setAttribute('cy', '50');
    circle.setAttribute('r', '45');
    circle.setAttribute('pathLength', '100');
    circle.setAttribute('class', name);
    if (name === 'ring-value') {
      circle.setAttribute('stroke-dasharray', '100');
      circle.setAttribute('stroke-dashoffset', String(100 - 100 * score));
    }
    svg.append(circle);
  }
  return svg;
}

function heroCard(row) {
  const recipe = row.recipe;
  const node = element('article', undefined, 'hero');
  const body = element('div');
  body.append(
    element('div', mode === 'inverse' ? 'LEAST COMPATIBLE' : 'MOST COMPATIBLE', 'eyebrow hero-label'),
    element('h3', recipe.name),
    element('p', recipe.country + ' · ' + recipe.minutes + ' min · ' + row.missing.length + '/' + row.total + ' ingredients missing'),
    button('See ingredients', 'hero-action', () => showDetails(row))
  );
  const gauge = element('div', undefined, 'gauge');
  gauge.append(scoreRing(activeScore(row)), element('strong', pct(activeScore(row))), element('span', mode === 'inverse' ? 'MISSING' : 'MATCHED'));
  node.append(body, gauge);
  return node;
}

function recipeCard(row) {
  const card = button('', 'recipe-card', () => showDetails(row));
  const top = element('div', undefined, 'card-top');
  top.append(element('span', row.recipe.country, 'country'), element('span', pct(activeScore(row)), 'score'));
  card.append(top, element('h3', row.recipe.name), element('p', row.recipe.minutes + ' min · ' + row.recipe.category));

  const bar = element('progress', undefined, 'mini-bar');
  bar.max = row.total;
  bar.value = mode === 'inverse' ? row.missing.length : row.matched;
  bar.setAttribute('aria-label', 'Ingredient score');
  const footer = element('div', undefined, 'card-foot');
  footer.append(element('span', row.missing.length + ' missing'), element('span', row.matched + ' matched'));
  card.append(bar, footer);
  return card;
}

function renderResults() {
  results = engine.rankRecipes(data.recipes, pantry, {
    mode,
    country: $('country').value,
    category: $('category').value,
    maxMinutes: Number($('max-time').value) || 0
  });
  $('hero').replaceChildren();
  $('result-list').replaceChildren();
  $('more').hidden = true;

  if (!pantry.size) {
    $('status').textContent = 'Add ingredients to see results.';
    renderEmpty('What is in your fridge?', 'Add an ingredient or try the sample pantry.');
    return;
  }
  if (!results.length) {
    $('status').textContent = 'No recipes match your filters.';
    renderEmpty('No results', 'Try a different country, meal type or time limit.');
    return;
  }

  const zero = results.filter(row => row.matched === 0).length;
  $('status').textContent = results.length + ' recipes · ' + zero + ' with no matching ingredients';
  $('hero').append(heroCard(results[0]));
  for (const row of results.slice(1, shown + 1)) $('result-list').append(recipeCard(row));
  $('more').hidden = results.length <= shown + 1;
}

function showAbout() {
  const body = $('dialog-body');
  body.replaceChildren(
    element('h2', 'Fridge of Disappointment'),
    element('p', 'Version ' + VERSION),
    element('p', 'Recipes ranked by how many ingredients you do not have. No account, no internet required.'),
    element('p', 'Data: ' + data.source.name + ' ' + data.source.version + '. ' + data.source.attribution + '. ' + data.source.license + '.')
  );
  const links = element('div', undefined, 'links');
  links.append(link('Dataset', data.source.url), link('Data license', data.source.licenseUrl), link('Check for updates', RELEASES));
  body.append(links, element('p', 'Download a newer release from GitHub to update manually.'));
  $('dialog').showModal();
}

function bindEvents() {
  const compact = matchMedia('(max-width: 760px)');
  const syncFilters = () => { $('filters').open = !compact.matches; };
  syncFilters();
  if (compact.addEventListener) compact.addEventListener('change', syncFilters);
  else compact.addListener(syncFilters);
  $('theme').onclick = () => {
    theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    writeLocal('fridge.theme', theme);
    applyTheme();
  };
  $('search').addEventListener('input', renderSuggestions);
  $('search').onkeydown = event => {
    if (event.key === 'Enter') { event.preventDefault(); addInput(); }
  };
  $('add').onclick = addInput;
  $('sample').onclick = () => {
    pantry = new Set(SAMPLE.filter(id => catalog.records.has(id)));
    pantryChanged();
  };
  $('clear').onclick = () => { pantry.clear(); pantryChanged(); };
  for (const id of ['country', 'category', 'max-time']) $(id).onchange = () => { shown = 8; renderResults(); };
  for (const choice of ['inverse', 'normal']) {
    $('mode-' + choice).onclick = () => {
      mode = choice;
      shown = 8;
      $('mode-inverse').setAttribute('aria-pressed', String(mode === 'inverse'));
      $('mode-normal').setAttribute('aria-pressed', String(mode === 'normal'));
      renderResults();
    };
  }
  $('more').onclick = () => { shown += 12; renderResults(); };
  $('close-dialog').onclick = () => $('dialog').close();
  $('about').onclick = showAbout;
}

applyTheme();
populateFilters();
bindEvents();
renderPantry();
renderResults();
