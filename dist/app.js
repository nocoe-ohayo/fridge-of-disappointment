'use strict';

const $ = id => document.getElementById(id);
const data = globalThis.FR_DATA;
const engine = globalThis.Fridge;
const catalog = engine.buildCatalog(data.catalog);
const VERSION = '1.2.0';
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
let shown = 12;
let selectedId = null;
// CSS media query boundaries mirror BREAKPOINTS in design-spec.js.
const compact = matchMedia('(max-width: ' + BREAKPOINTS.mobileMax + 'px)');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
let dialogOpener;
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

function symbol(name) {
  const paths = {
    remove: 'M6 6l12 12M18 6 6 18',
    chevron: 'm9 6 6 6-6 6',
    matched: 'm5 12 5 5L19 7',
    missing: 'M7 12h10'
  };
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', paths[name]);
  svg.append(path);
  return svg;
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
  const prefersDark = systemTheme.matches;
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
  $('country-count').textContent = countries.length + ' countries';
  $('version').textContent = VERSION;
}

function renderSuggestions() {
  const query = $('search').value;
  $('search').removeAttribute('aria-invalid');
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
    const remove = button('', '', () => {
      pantry.delete(id);
      pantryChanged();
    });
    remove.append(symbol('remove'));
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
  shown = 12;
  selectedId = null;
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
  $('search').setAttribute('aria-invalid', String(!matches.length));
  $('suggestions').prepend(element('span', message, 'empty-small validation'));
}

function openDialog() {
  const dialog = $('dialog');
  dialogOpener = document.activeElement;
  dialog.showModal();
  const heading = $('dialog-body').querySelector('h2');
  if (heading) {
    heading.id = 'dialog-title';
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  dialog.scrollTop = 0;
}

function showDetails(row) {
  const recipe = row.recipe;
  const body = $('dialog-body');
  body.replaceChildren(
    element('div', recipe.country + ' / ' + recipe.category.toUpperCase(), 'inspector-label'),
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
  openDialog();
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

function ingredientSection(label, items, matched = false) {
  const section = element('section', undefined, 'ingredient-section');
  section.append(element('h4', label + ' (' + items.length + ')'));
  if (!items.length) {
    section.append(element('p', 'None', 'empty-small'));
    return section;
  }
  const list = element('ul', undefined, 'ingredient-list' + (matched ? ' matched' : ''));
  for (const item of items) {
    const li = element('li');
    li.append(symbol(matched ? 'matched' : 'missing'), element('span', item.name));
    list.append(li);
  }
  section.append(list);
  return section;
}

function heroCard(row) {
  const recipe = row.recipe;
  const node = element('article', undefined, 'hero');
  node.append(
    element('div', 'Selected recipe', 'inspector-label'),
    element('h3', recipe.name),
    element('p', recipe.country + ' · ' + recipe.minutes + ' min', 'meta')
  );
  const summary = element('div', undefined, 'summary-row');
  const gauge = element('div', undefined, 'gauge');
  gauge.append(scoreRing(activeScore(row)), element('strong', pct(activeScore(row))), element('span', mode === 'inverse' ? 'missing' : 'matched'));
  const counts = element('div', undefined, 'summary-counts');
  for (const [title, value] of [['Required', row.total], ['Missing', row.missing.length], ['Available', row.matched]]) {
    const line = element('span', title + '  ');
    line.append(element('strong', value));
    counts.append(line);
  }
  summary.append(gauge, counts);
  node.append(summary, ingredientSection('Missing', row.missing), ingredientSection('Available', row.have, true));
  node.append(button('See ingredients', 'hero-action', () => showDetails(row)));
  return node;
}

function selectRecipe(row) {
  selectedId = row.recipe.id;
  if (compact.matches) {
    showDetails(row);
    return;
  }
  $('hero').replaceChildren(heroCard(row));
  $('hero').scrollTop = 0;
  for (const item of $('result-list').children) {
    const selected = item.dataset.recipe === selectedId;
    item.classList.toggle('is-selected', selected);
    item.setAttribute('aria-pressed', String(selected));
  }
}

function recipeCard(row) {
  const card = button('', 'recipe-card', () => selectRecipe(row));
  const selected = row.recipe.id === selectedId;
  card.dataset.recipe = row.recipe.id;
  card.classList.toggle('is-selected', selected);
  card.setAttribute('aria-pressed', String(selected));
  const body = element('div', undefined, 'recipe-row-main');
  body.append(element('h3', row.recipe.name), element('p', row.recipe.country + ' · ' + row.recipe.minutes + ' min'));
  const score = element('div', undefined, 'recipe-row-score');
  score.append(element('strong', pct(activeScore(row))), element('small', row.missing.length + '/' + row.total + ' missing'));
  const arrow = element('span', undefined, 'chevron');
  arrow.append(symbol('chevron'));
  card.append(body, score, arrow);
  return card;
}

function setView(view) {
  document.body.dataset.view = view;
  for (const name of ['pantry', 'recipes']) {
    if (view === name) $('tab-' + name).setAttribute('aria-current', 'page');
    else $('tab-' + name).removeAttribute('aria-current');
  }
  if (compact.matches) window.scrollTo(0, 0);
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
  $('score-column').textContent = mode === 'inverse' ? 'Missing' : 'Available';

  if (!pantry.size || !results.length) {
    const heading = !pantry.size ? 'No pantry items' : 'No recipes found';
    const description = !pantry.size ? 'Add ingredients to your pantry.' : 'Adjust the recipe filters.';
    $('status').textContent = description;
    renderEmpty(heading, description);
    const empty = element('div', undefined, 'empty');
    empty.append(element('h3', heading), element('p', description));
    if (!pantry.size) empty.append(button('Open pantry', 'text-button', () => setView('pantry')));
    $('result-list').append(empty);
    return;
  }

  const zero = results.filter(row => row.matched === 0).length;
  $('status').textContent = `${results.length} results · ${zero} with no matching ingredients`;
  const visible = results.slice(0, shown);
  const selected = visible.find(row => row.recipe.id === selectedId) || visible[0];
  selectedId = selected.recipe.id;
  $('hero').append(heroCard(selected));
  $('hero').scrollTop = 0;
  for (const row of visible) $('result-list').append(recipeCard(row));
  $('more').hidden = results.length <= shown;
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
  openDialog();
}

function bindEvents() {
  $('tab-pantry').onclick = () => setView('pantry');
  $('tab-recipes').onclick = () => setView('recipes');
  $('show-recipes').onclick = () => setView('recipes');
  setView(pantry.size ? 'recipes' : 'pantry');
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
    if (compact.matches) setView('recipes');
  };
  $('clear').onclick = () => { pantry.clear(); pantryChanged(); };
  for (const id of ['country', 'category', 'max-time']) $(id).onchange = () => { shown = 12; selectedId = null; renderResults(); };
  for (const choice of ['inverse', 'normal']) {
    $('mode-' + choice).onclick = () => {
      mode = choice;
      shown = 12;
      selectedId = null;
      $('mode-inverse').setAttribute('aria-pressed', String(mode === 'inverse'));
      $('mode-normal').setAttribute('aria-pressed', String(mode === 'normal'));
      renderResults();
    };
  }
  $('more').onclick = () => { shown += 12; renderResults(); };
  $('close-dialog').onclick = () => $('dialog').close();
  $('dialog').addEventListener('close', () => {
    if (dialogOpener?.isConnected) dialogOpener.focus({ preventScroll: true });
  });
  systemTheme.addEventListener?.('change', applyTheme);
  document.addEventListener('keydown', event => {
    if (!compact.matches && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f' && !$('dialog').open) {
      event.preventDefault();
      $('search').focus();
    }
  });
  $('about').onclick = showAbout;
}

applyTheme();
populateFilters();
bindEvents();
renderPantry();
renderResults();
