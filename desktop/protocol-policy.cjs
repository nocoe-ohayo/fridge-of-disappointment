'use strict';

const fs = require('node:fs');
const path = require('node:path');

const STATIC_ASSETS = new Set([
  'index.html', 'app.css', 'tokens.css', 'app.js', 'android-report.js', 'newyear.js', 'newyear-bridge.js', 'design-spec.js',
  'i18n.js', 'glass.js', 'kun-welcome.svg', 'kun-exile.svg', 'engine.js',
  'data.js', 'recipe-guidance.js', 'brand-youtube.svg', 'brand-tiktok.svg',
  'brand-tiktok-dark.svg', 'brand-douyin.svg', 'brand-douyin-dark.svg',
  'brand-bilibili.svg', 'brand-google.svg', 'icon.svg',
  'feature-strings.js', 'extra-strings.js', 'content-localization.js',
  'library.js', 'library.css', 'stores.js', 'stores.css', 'achievements.js',
  'achievements.css', 'atlas.js', 'atlas.css', 'atlas-geometry.js',
  'challenges.js', 'art-fridge.svg', 'art-setting.svg', 'art-appliance.svg',
  'design-polish.css','holiday.js','christmas-turkey.svg','appliance-scene.html','appliance-scene.css','appliance-ui.js','appliance-fluid.js','appliance-volume.js','appliance-vapor.js'
]);
const SAFE_LOCALE = /^[A-Za-z][A-Za-z0-9-]{0,48}$/;
const CONTENT_SCRIPT = /^content-locales\/([A-Za-z][A-Za-z0-9-]{0,48})\.js$/;
const CONTENT_INDEXES = new Set(['content-locales/manifest.js','content-locales/locales.js']);

function readIndex(root, relative, name) {
  const candidate = path.join(root, ...relative.split('/'));
  if (fs.realpathSync(candidate) !== candidate || !fs.statSync(candidate).isFile()) return null;
  const text = fs.readFileSync(candidate, 'utf8');
  const prefix = 'globalThis.' + name + ' = ';
  if (!text.startsWith(prefix) || !text.endsWith(';\n')) return null;
  const json = JSON.parse(text.slice(prefix.length, -2));
  return json?.schemaVersion === 1 ? json : null;
}

function packIds(root) {
  try {
    const manifest = readIndex(root, 'content-locales/manifest.js', 'FR_CONTENT_MANIFEST');
    const config = readIndex(root, 'content-locales/locales.js', 'FR_CONTENT_LOCALES');
    if (!manifest?.packs || Array.isArray(manifest.packs) || !config?.locales || Array.isArray(config.locales)) return new Set();
    const allowed = new Set(Object.values(config.locales).flatMap(p => [p?.base, p?.stylePack]).filter(p => typeof p === 'string' && p !== 'en' && SAFE_LOCALE.test(p)));
    return new Set(Object.keys(manifest.packs).filter(p => allowed.has(p)));
  } catch { return new Set(); }
}
const RELEASES = 'https://github.com/nocoe-ohayo/fridge-of-disappointment/releases';
const TOKEN_VOCAB_URL = 'https://github.com/nocoe-ohayo/fridge-of-disappointment/blob/main/docs/token-vocabulary.json';
const ISSUES = 'https://github.com/nocoe-ohayo/fridge-of-disappointment/issues/new';
const ATLAS_TERMS = 'https://www.naturalearthdata.com/about/terms-of-use/';

function assetName(value, packs = new Set()) {
  try {
    // Match the complete, unambiguous URL before URL normalization or decoding.
    const match = /^fridge:\/\/app\/([A-Za-z0-9._/-]+)$/.exec(value);
    if (!match) return null;
    const name = match[1];
    const content = CONTENT_SCRIPT.exec(name);
    return STATIC_ASSETS.has(name) || CONTENT_INDEXES.has(name) ||
      (content && packs.has(content[1])) ? name : null;
  } catch {
    return null;
  }
}

function resolveAppAsset(value, distRoot) {
  try {
    const root = fs.realpathSync(distRoot);
    const name = assetName(value, value.startsWith('fridge://app/content-locales/') ? packIds(root) : undefined);
    if (!name) return null;
    const candidate = path.join(root, ...name.split('/'));
    const real = fs.realpathSync(candidate);
    if (real !== candidate || !real.startsWith(root + path.sep) || !fs.statSync(real).isFile()) return null;
    return real;
  } catch {
    return null;
  }
}

function externalAllowed(value, externalGuidanceAllowed) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
    if (externalGuidanceAllowed(url.href) || url.href === RELEASES || url.href === TOKEN_VOCAB_URL ||
        url.href === ATLAS_TERMS || ['theunitools.com', 'creativecommons.org'].includes(url.hostname)) return true;
    if (url.origin + url.pathname === ISSUES && !url.hash && url.href.length <= 7000) {
      const keys = [...url.searchParams.keys()];
      if (keys.length === 0) return true; // blank issue composer after copying an overlong report
      return keys.length === 2 && keys.filter(k => k === 'title').length === 1 &&
        keys.filter(k => k === 'body').length === 1 &&
        Array.from(url.searchParams.get('title') || '').length <= 70 &&
        !!url.searchParams.get('body')?.trim();
    }
    return false;
  } catch {
    return false;
  }
}

module.exports = { STATIC_ASSETS, assetName, resolveAppAsset, externalAllowed };
