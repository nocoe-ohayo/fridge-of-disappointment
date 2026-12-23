(function (root) {
  'use strict';

  const aliases = {
    eggs: 'egg', egg: 'egg', onions: 'onion', tomatoes: 'tomato',
    potatoes: 'potato', 'cooking oil': 'oil', 'black pepper': 'black-pepper',
    'white pepper': 'white-pepper', 'tomato paste': 'tomatopaste',
    'bell pepper': 'bell-pepper', 'bell peppers': 'bell-pepper',
    scallions: 'greenonion', 'spring onions': 'greenonion',
    scallion: 'greenonion', 'plain flour': 'flour', 'olive oil':'oliveoil',
    'soy sauce':'soysauce', 'brown sugar':'brownsugar', 'bay leaf':'bayleaf', 'bay leaves':'bayleaf'
  };

  function normalize(value) {
    return String(value ?? '')
      .normalize('NFKC')
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  }

  function names(item) {
    return [item.id, item.name, ...item.aliases];
  }

  function byPopularity(a, b) {
    return b.count - a.count || a.id.localeCompare(b.id);
  }

  function searchScore(name, query) {
    const key = normalize(name);
    if (key === query) return 4;
    if (key.startsWith(query)) return 3;
    if (key.split(' ').some(word => word.startsWith(query))) return 2;
    return key.includes(query) ? 1 : 0;
  }

  function buildCatalog(catalog) {
    const records = new Map(catalog.map(item => [item.id, item]));
    const keys = new Map();

    for (const item of catalog) {
      for (const name of names(item)) {
        const key = normalize(name);
        if (!keys.has(key)) keys.set(key, new Set());
        keys.get(key).add(item.id);
      }
    }

    function exact(value) {
      const key = normalize(value);
      if (!key) return null;
      if (aliases[key] && records.has(aliases[key])) return aliases[key];
      if (records.has(key)) return key;

      const matches = keys.get(key);
      return matches?.size === 1 ? matches.values().next().value : null;
    }

    function search(value, limit = 12) {
      const query = normalize(value);
      if (!query) return [...catalog].sort(byPopularity).slice(0, limit);

      return catalog
        .map(item => ({ item, score: Math.max(...names(item).map(name => searchScore(name, query))) }))
        .filter(hit => hit.score > 0)
        .sort((a, b) => b.score - a.score || byPopularity(a.item, b.item))
        .slice(0, limit)
        .map(hit => hit.item);
    }

    return { records, exact, search };
  }

  function evaluate(recipe, pantry) {
    const owned = pantry instanceof Set ? pantry : new Set(pantry);
    const ingredients = new Map(recipe.ingredients.map(item => [item.id, item]));
    if (!ingredients.size) throw new Error('Recipe has no ingredient IDs');

    const have = [];
    const missing = [];
    for (const item of ingredients.values()) {
      (owned.has(item.id) ? have : missing).push(item);
    }

    const total = ingredients.size;
    const matched = have.length;
    return {
      recipe, total, matched, missing, have,
      compatibility: matched / total,
      disappointment: missing.length / total
    };
  }

  function matchesFilters(recipe, options) {
    if (options.country && recipe.country !== options.country) return false;
    if (options.category && recipe.category !== options.category) return false;
    if (options.maxMinutes && !(recipe.minutes > 0 && recipe.minutes <= options.maxMinutes)) return false;
    return true;
  }

  function compareRecipes(a, b, normal) {
    // Compare the fractions before rounding for display.
    const cross = a.matched * b.total - b.matched * a.total;
    if (cross) return normal ? -cross : cross;

    const count = normal ? b.matched - a.matched : b.missing.length - a.missing.length;
    if (count) return count;
    if (a.recipe.id < b.recipe.id) return -1;
    if (a.recipe.id > b.recipe.id) return 1;
    return 0;
  }

  function rankRecipes(recipes, pantry, options = {}) {
    const owned = new Set(pantry);
    if (!owned.size) return [];

    const normal = options.mode === 'normal';
    return recipes
      .filter(recipe => matchesFilters(recipe, options))
      .map(recipe => evaluate(recipe, owned))
      .sort((a, b) => compareRecipes(a, b, normal));
  }

  // Empty pantries can take an explicit challenge without changing the
  // existing conventional ranking/empty-state behavior.
  function challengeRows(recipes, pantry, options = {}) {
    const owned = new Set(pantry);
    return recipes.filter(recipe => matchesFilters(recipe, options))
      .map(recipe => evaluate(recipe, owned))
      .filter(row => row.matched === 0);
  }

  function percentage(number) {
    return Math.round(number * 1000) / 10;
  }

  const api = { normalize, buildCatalog, evaluate, rankRecipes, challengeRows, percentage };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Fridge = api;
})(globalThis);
