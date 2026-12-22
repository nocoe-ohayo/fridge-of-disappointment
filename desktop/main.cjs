'use strict';

const { app, BrowserWindow, protocol, net, shell, session } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const files = new Set(['index.html', 'app.css', 'tokens.css', 'app.js', 'design-spec.js', 'i18n.js', 'glass.js', 'kun-welcome.svg', 'kun-exile.svg', 'engine.js', 'data.js', 'recipe-guidance.js', 'brand-youtube.svg', 'brand-tiktok.svg', 'brand-tiktok-dark.svg', 'brand-douyin.svg', 'brand-douyin-dark.svg', 'brand-bilibili.svg', 'brand-google.svg', 'icon.svg']);
const { externalGuidanceAllowed } = require('./dist/recipe-guidance.js');
const RELEASES = 'https://github.com/nocoe-ohayo/fridge-of-disappointment/releases';
const TOKEN_VOCAB_URL = 'https://github.com/nocoe-ohayo/fridge-of-disappointment/blob/main/docs/token-vocabulary.json';

protocol.registerSchemesAsPrivileged([{
  scheme: 'fridge',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true }
}]);

app.setName('Fridge of Disappointment');
const userData = path.join(app.getPath('appData'), 'FridgeOfDisappointment');
fs.mkdirSync(userData, { recursive: true });
app.setPath('userData', userData);

function externalAllowed(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
    return externalGuidanceAllowed(url.href) || url.href === RELEASES || url.href === TOKEN_VOCAB_URL || ['theunitools.com', 'creativecommons.org'].includes(url.hostname);
  } catch {
    return false;
  }
}

function handleOpen(url) {
  if (externalAllowed(url)) shell.openExternal(url).catch(() => {});
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1180, height: 880, minWidth: 375, minHeight: 600,
    title: 'Fridge of Disappointment', backgroundColor: '#f4f6fb',
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true, show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true }
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    handleOpen(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith('fridge://app/')) return;
    event.preventDefault();
    handleOpen(url);
  });
  win.once('ready-to-show', () => win.show());
  win.loadURL('fridge://app/index.html');
}

app.whenReady().then(() => {
  protocol.handle('fridge', request => {
    const url = new URL(request.url);
    const name = url.pathname.slice(1);
    if (url.hostname !== 'app' || !files.has(name)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(path.join(__dirname, 'dist', name)).toString());
  });
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  createWindow();
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) createWindow();
  });
});
app.on('window-all-closed', () => app.quit());
