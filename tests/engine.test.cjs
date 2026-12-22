const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../dist/engine.js');
require('../dist/data.js');
const data = globalThis.FR_DATA;

function recipe(id, ids) {
  return {
    id, name: id, country: 'X', category: 'main', minutes: 10,
    ingredients: ids.map(id => ({ id, name: id }))
  };
}

test('source corpus integrity', () => {
  assert.equal(data.recipes.length, 3332);
  assert.equal(data.recipes.filter(r=>r.source?.name==='UniTools World Recipes').length,501);
  assert.equal(data.recipes.reduce((n,r)=>n+r.steps.length,0),21239);
  assert.equal(new Set(data.recipes.map(row => row.id)).size, data.recipes.length);
  assert.equal(data.source.license, 'CC BY-SA 4.0');
  const ids = new Set(data.catalog.map(item => item.id));
  for (const row of data.recipes) {
    assert.ok(row.ingredients.length);
    assert.ok(row.steps.length && row.steps.every(step=>typeof step.text==='string' && step.text.trim()));
    assert.ok(row.measurements.length && row.source.license==='CC BY-SA 4.0');
    assert.deepEqual(new Set(row.measurements.map(i=>i.id)),new Set(row.ingredients.map(i=>i.id)));
    assert.equal(new Set(row.ingredients.map(item => item.id)).size, row.ingredients.length);
    assert.ok(row.ingredients.every(item => ids.has(item.id)));
  }
});

test('normalization and aliases', () => {
  const catalog = engine.buildCatalog(data.catalog);
  assert.equal(catalog.exact('  EGGS '), 'egg');
  assert.equal(catalog.exact('tomatoes'), 'tomato');
  assert.equal(catalog.exact('this does not exist'), null);
  assert.ok(catalog.search('rice').some(item => item.id === 'rice'));
});

test('zero matches and forward comparison', () => {
  const recipes = [recipe('a', ['egg']), recipe('b', ['rice', 'salt']), recipe('c', ['egg', 'rice'])];
  assert.equal(engine.rankRecipes(recipes, ['egg'])[0].recipe.id, 'b');
  assert.equal(engine.rankRecipes(recipes, ['egg'], { mode: 'normal' })[0].recipe.id, 'a');
});

test('exact integer tie, stable missing-count and ID', () => {
  const recipes = [recipe('b', ['x', 'b']), recipe('a', ['x', 'c']), recipe('z', ['x', 'y', 'a', 'b'])];
  assert.deepEqual(engine.rankRecipes(recipes, ['x', 'y']).map(row => row.recipe.id), ['z', 'a', 'b']);
});

test('duplicate recipe and pantry IDs are not counted twice', () => {
  const row = engine.evaluate(recipe('a', ['x', 'x', 'y']), ['x', 'x']);
  assert.equal(row.total, 2);
  assert.equal(row.matched, 1);
  assert.equal(row.disappointment, 0.5);
});

test('no phantom zero', () => {
  const recipes = [recipe('a', ['x', 'y']), recipe('b', ['x'])];
  assert.equal(engine.rankRecipes(recipes, ['x'])[0].disappointment, 0.5);
});

test('empty inventory and filtering', () => {
  const recipes = [recipe('a', ['x'])];
  assert.deepEqual(engine.rankRecipes(recipes, []), []);
  assert.deepEqual(engine.rankRecipes(recipes, ['y'], { country: 'Y' }), []);
  assert.deepEqual(engine.rankRecipes(recipes, ['y'], { maxMinutes: 5 }), []);
});

test('ranking invariants across sampled inventories', () => {
  for (let n = 0; n < 20; n++) {
    const pantry = data.catalog.filter((_, i) => i % 73 === n).map(item => item.id);
    const before = engine.rankRecipes(data.recipes, pantry);
    const after = engine.rankRecipes(data.recipes, [...pantry, 'salt']);
    const afterById = new Map(after.map(row => [row.recipe.id, row]));
    for (let i = 1; i < before.length; i++) {
      const a = before[i - 1], b = before[i];
      assert.ok(a.matched * b.total <= b.matched * a.total);
    }
    for (const row of before) {
      assert.equal(row.missing.length + row.matched, row.total);
      assert.ok(afterById.get(row.recipe.id).disappointment <= row.disappointment + 1e-12);
    }
  }
});

test('sample pantry still gets all 17 ingredients wrong', () => {
  const pantry = ['egg', 'rice', 'tomato', 'milk', 'bread'];
  const row = engine.rankRecipes(data.recipes.filter(r=>r.source.name==='UniTools World Recipes'), pantry)[0];
  assert.equal(row.recipe.name, 'Katong laksa');
  assert.equal(row.missing.length, 17);
  assert.equal(row.matched, 0);
});

test('expanded catalog preserves the original example and supports actual inverse ranking',()=>{
  const pantry=['egg','rice','tomato','milk','bread'];
  const ranks=engine.rankRecipes(data.recipes,pantry);
  assert.equal(ranks.length,data.recipes.length);
  assert.equal(ranks[0].matched,0);
  const original=ranks.find(r=>r.recipe.id==='laksa-singapore');
  assert.equal(original.matched,0);
  assert.equal(original.missing.length,17);
  assert.ok(original.recipe.steps.length);
});
