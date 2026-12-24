'use strict';

const { app, BrowserWindow, protocol, net, shell, session } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const { resolveAppAsset, externalAllowed } = require('./protocol-policy.cjs');
const { externalGuidanceAllowed } = require('./dist/recipe-guidance.js');

protocol.registerSchemesAsPrivileged([{
  scheme: 'fridge',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true }
}]);

app.setName('Fridge of Disappointment');
if(process.platform==='win32') app.setAppUserModelId('org.fridgedisappointment');
const userData = path.join(app.getPath('appData'), 'FridgeOfDisappointment');
fs.mkdirSync(userData, { recursive: true });
app.setPath('userData', userData);

function handleOpen(url) {
  if (externalAllowed(url, externalGuidanceAllowed)) shell.openExternal(url).catch(() => {});
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1180, height: 880, minWidth: 375, minHeight: 600,
    title: 'Fridge of Disappointment', backgroundColor: '#f6f5f1',
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true, show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, preload:path.join(__dirname,'newyear-preload.cjs') }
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
  // Keep the embedded renderer on its single bundled document.
  win.webContents.on('will-frame-navigate', (event, details) => {
    const frame = details && typeof details === 'object' ? details : event;
    if (frame.isMainFrame === false && frame.url !== 'fridge://app/appliance-scene.html') event.preventDefault();
  });
  win.once('ready-to-show', () => win.show());
  win.loadURL('fridge://app/index.html');
}

app.whenReady().then(() => {
  protocol.handle('fridge', request => {
    const file = resolveAppAsset(request.url, path.join(__dirname, 'dist'));
    if (!file) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  require("./newyear-notifications.cjs")();
  createWindow();
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) createWindow();
  });
});
app.on('window-all-closed', () => app.quit());
