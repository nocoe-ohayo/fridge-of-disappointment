/* Local favorites and browsing history. No network, telemetry or fabricated entries. */
(function (root) {
  'use strict';
  const STORAGE_KEY = 'fridge.library.v1';
  const HISTORY_LIMIT = 100;
  const FAVORITES_LIMIT = 10000;
  const PAGE_SIZE = 24;

  function validId(id) {
    return typeof id === 'string' && id.trim().length > 0 &&
      id.length <= 512 && !/[\u0000-\u001f\u007f]/.test(id);
  }
  function cleanIds(list, limit) {
    if (!Array.isArray(list)) return [];
    const unique = new Set();
    for (const id of list) {
      if (!validId(id) || unique.has(id)) continue;
      unique.add(id);
      if (unique.size >= limit) break;
    }
    return Array.from(unique);
  }
  function createStore(storage) {
    let stored = {};
    try {
      const parsed = JSON.parse(storage && storage.getItem(STORAGE_KEY) || '{}');
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) stored = parsed;
    } catch (_) { /* corrupt or denied storage starts with an empty in-memory store */ }
    let favorites = cleanIds(stored.favorites, FAVORITES_LIMIT);
    let history = cleanIds(stored.history, HISTORY_LIMIT);
    function snapshot() { return { favorites: favorites.slice(), history: history.slice() }; }
    function persist() {
      try { if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(snapshot())); }
      catch (_) { /* continue in memory for this session if private/quota-limited */ }
    }
    function isFavorite(id) { return validId(id) && favorites.includes(id); }
    function toggle(id) {
      if (!validId(id)) return false;
      if (favorites.includes(id)) {
        favorites = favorites.filter(existing => existing !== id);
        persist();
        return false;
      }
      favorites = [id, ...favorites].slice(0, FAVORITES_LIMIT);
      persist();
      return true;
    }
    function record(id) {
      if (!validId(id)) return false;
      // Recency order changes only when the enclosing app explicitly opens a recipe.
      history = [id, ...history.filter(existing => existing !== id)].slice(0, HISTORY_LIMIT);
      persist();
      return true;
    }
    function clearHistory() {
      history = [];
      persist();
    }
    return { snapshot, isFavorite, toggle, record, clearHistory };
  }

  function availableStorage() {
    try { return root.localStorage; }
    catch (_) { return null; }
  }
  const store = createStore(availableStorage());
  const svgNS = 'http://www.w3.org/2000/svg';
  function star(active) {
    const node = document.createElementNS(svgNS, 'svg');
    node.setAttribute('viewBox', '0 0 24 24');
    node.setAttribute('aria-hidden', 'true');
    node.setAttribute('focusable', 'false');
    node.setAttribute('data-filled', String(active));
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', 'M12 2.8l2.85 5.77 6.37.93-4.61 4.49 1.09 6.34L12 17.34l-5.7 3 1.09-6.34-4.61-4.49 6.37-.93L12 2.8z');
    node.append(path);
    return node;
  }
  function chevron() {
    const node = document.createElementNS(svgNS, 'svg');
    node.setAttribute('viewBox','0 0 24 24');
    node.setAttribute('aria-hidden','true');
    node.setAttribute('focusable','false');
    const path = document.createElementNS(svgNS,'path');
    path.setAttribute('d','m9 18 6-6-6-6');
    node.append(path);
    return node;
  }

  function open(ctx) {
    const body = ctx.navigate(ctx.t('library'));
    const wrapper = ctx.el('div', undefined, 'fridge-library');
    body.append(wrapper);
    const recipeIndex = new Map(ctx.recipes.filter(recipe => recipe && validId(recipe.id))
      .map(recipe => [recipe.id, recipe]));

    // A locale may intentionally render invisible or unusual labels. Supply an
    // accessible fallback for icon controls without changing the visual locale.
    function access(key, fallback) {
      const value = typeof ctx.a === 'function' ? ctx.a(key) : ctx.t(key);
      return typeof value === 'string' && value.replace(/[\u200b-\u200d\ufeff\s]/g,'') ? value : fallback;
    }
    const shown = { favorites: PAGE_SIZE, history: PAGE_SIZE };
    let confirmClear = false;

    function focusAfterRender(action, section, id) {
      for (const control of wrapper.querySelectorAll('[data-library-action]')) {
        if (control.dataset.libraryAction === action &&
            control.dataset.librarySection === section &&
            (id === undefined || control.dataset.libraryId === id)) {
          control.focus({ preventScroll: true });
          return;
        }
      }
      const heading = wrapper.querySelector(section === 'favorites' ? '#library-favorites-title' : '#library-history-title');
      if (heading) heading.focus({ preventScroll: true });
    }

    function action(label, classes, key, section, run, id) {
      const node = ctx.button(label, classes, run);
      node.type = 'button';
      node.dataset.libraryAction = key;
      node.dataset.librarySection = section;
      if (id !== undefined) node.dataset.libraryId = id;
      return node;
    }

    function recipeRow(recipe, section) {
      const li = ctx.el('li', undefined, 'fridge-library-row');
      li.dataset.recipeId = recipe.id;
      const name = ctx.recipeName(recipe);
      const title = typeof name === 'string' ? name : String(name ?? '');
      const location = recipe.country ? ctx.countryName(recipe.country) : '';
      const detailAction = action('', 'fridge-library-recipe', 'open', section, () => ctx.openRecipe(recipe), recipe.id);
      const main = ctx.el('span', undefined, 'fridge-library-name');
      main.append(ctx.el('span', title, 'fridge-library-title'));
      if (location) main.append(ctx.el('span', location, 'fridge-library-meta'));
      detailAction.append(main, chevron());
      detailAction.setAttribute('aria-label', title.replace(/[\u200b-\u200d\ufeff\s]/g,'') ? title : (recipe.name || 'Recipe'));

      const saved = store.isFavorite(recipe.id);
      const key = saved ? 'removeFavorite' : 'addFavorite';
      const favorite = action('', 'fridge-library-star', 'toggle', section, () => {
        store.toggle(recipe.id);
        render();
        // Removing a library favorite can remove the focused row. Focus the
        // section heading when no corresponding control remains.
        focusAfterRender('toggle', section, recipe.id);
      }, recipe.id);
      favorite.setAttribute('aria-pressed', String(saved));
      favorite.setAttribute('aria-label', access(key, saved ? 'Remove from favorites' : 'Add to favorites') +
        (title ? ': ' + title : ''));
      favorite.title = access(key, saved ? 'Remove from favorites' : 'Add to favorites');
      favorite.append(star(saved));
      li.append(detailAction, favorite);
      return li;
    }

    function section(name, ids) {
      const pane = ctx.el('section', undefined, 'fridge-library-section');
      pane.setAttribute('aria-labelledby', 'library-' + name + '-title');
      const valid = ids.filter(id => recipeIndex.has(id));
      const header = ctx.el('div', undefined, 'fridge-library-header');
      const heading = ctx.el('h3', ctx.t(name));
      heading.id = 'library-' + name + '-title';
      heading.tabIndex = -1;
      const count = ctx.el('span', String(valid.length), 'fridge-library-count');
      count.setAttribute('aria-hidden','true');
      header.append(heading, count);
      if (name === 'history' && valid.length && !confirmClear) {
        header.append(action(ctx.t('clearHistory'), 'text-button fridge-library-clear', 'clear', name, () => {
          confirmClear = true;
          render();
          focusAfterRender('cancel',name);
        }));
      }
      pane.append(header);
      if (name === 'history' && confirmClear) {
        const prompt = ctx.el('div', undefined, 'fridge-library-confirm');
        prompt.setAttribute('role','group');
        prompt.setAttribute('aria-label', access('clearConfirm','Clear browsing history?'));
        prompt.append(ctx.el('p',ctx.t('clearConfirm')));
        const controls = ctx.el('div',undefined,'fridge-library-confirm-actions');
        controls.append(
          action(ctx.t('cancelAction'),'hero-action','cancel',name,()=>{
            confirmClear=false;render();focusAfterRender('clear',name);
          }),
          action(ctx.t('clearHistory'),'primary','confirm',name,()=>{
            store.clearHistory();confirmClear=false;render();focusAfterRender('clear',name);
          })
        );
        prompt.append(controls);
        pane.append(prompt);
      }
      if (!valid.length) {
        const empty = ctx.el('p', ctx.t(name === 'favorites' ? 'noFavorites' : 'noHistory'), 'fridge-library-empty');
        pane.append(empty);
        return pane;
      }
      const list = ctx.el('ul', undefined, 'fridge-library-list');
      for (const id of valid.slice(0,shown[name])) list.append(recipeRow(recipeIndex.get(id),name));
      pane.append(list);
      if (shown[name] < valid.length) {
        pane.append(action(ctx.t('more'), 'hero-action fridge-library-more', 'more', name, () => {
          const next = valid[shown[name]];
          shown[name] += PAGE_SIZE;
          render();
          focusAfterRender('open',name,next);
        }));
      }
      return pane;
    }

    function render() {
      const current = store.snapshot();
      wrapper.replaceChildren(section('favorites',current.favorites),section('history',current.history));
    }
    render();
  }

  const api = { record: store.record, isFavorite: store.isFavorite, toggle: store.toggle, open,
    snapshot: store.snapshot, clearHistory: store.clearHistory, createStore, STORAGE_KEY, HISTORY_LIMIT, FAVORITES_LIMIT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FridgeLibrary = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
